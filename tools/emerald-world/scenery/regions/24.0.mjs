// Meteor Falls • the flooded caldera, 1F room 1
export const name = "Meteor Falls";
export const indoor = true;
// Town rig fallbacks for Magma, Archie, Aqua and Cozmo. The first four
// objects are flag-controlled pickups. Live graphic IDs take precedence.
export const actors = { 5: 7, 6: 7, 7: 2, 8: 3, 9: 3, 10: 8 };

export default function meteorFalls({ T, root, map, random }) {
  const { PI, floor, round, sin, cos, sqrt, abs, min, max, hypot, exp } = Math;
  const { width, height, tile, solid, warps } = map;
  const tau = PI * 2,
    smooth = T.MathUtils.smoothstep;
  const sat = (t) => max(0, min(1, t));
  const range = (a, b) => a + (b - a) * random();
  const angle = () => tau * random();
  const pick = (a) => a[floor(random() * a.length)];
  const sq = (x) => x * x;
  const bell = (t) => exp(-t * t);
  const hash = (x, z) => {
    const a = sin(71.13 * x + 177.79 * z + 3.7) * 43758.5453;
    return a - floor(a);
  };
  const pigments = new Map();
  function paint(c) {
    if (c.isColor) return c;
    if (!pigments.has(c)) pigments.set(c, new T.Color(c));
    return pigments.get(c);
  }
  const mix = (a, b, k) => paint(a).clone().lerp(paint(b), sat(k));
  const add = (a, b, k) => a.add(paint(b).clone().multiplyScalar(k));
  const ink = 0x191830,
    plum = 0x452944,
    wine = 0x78414a,
    red = 0xad5734;
  const amber = 0xe68a37,
    honey = 0xffbc51,
    butter = 0xffe59a,
    gold = 0xffd366;
  const trench = 0x183164,
    ice = 0xc1ffff;
  const milk = 0xfff8d7,
    fern = 0x298467;

  // The compiler culls in five-tile blocks. Keep continuous faces indexed
  // within each block and give the walking surface the contact-shadow pass.
  const patches = new Map();
  let p;
  function at(x, z, kind = 0) {
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), kind].join();
    if (!patches.has(key)) patches.set(key, { xyz: [], rgb: [], idx: [], shared: new Map(), kind });
    p = patches.get(key);
  }
  const count = () => p.xyz.length / 3;
  function point(x, y, z, tint, k = 1) {
    const c = paint(tint);
    p.rgb.push(k * c.r, k * c.g, k * c.b);
    return p.xyz.push(x, y, z) / 3 - 1;
  }
  function quad(a, b, c, d) {
    p.idx.push(a, b, c, a, c, d);
  }
  function belt(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, tip) {
    for (let i = 0; i < n; i++) p.idx.push(a + i, tip, a + ((i + 1) % n));
  }
  // Inclined, weathered extrusions. A sharp shoulder catches the key,
  // while the foot picks up violet from the seams between neighbouring slabs.
  function rock(x, y, z, w, h, d, base, top = base, turn = 0, n = 8, ore = false) {
    const phase = angle(),
      lean = range(-0.16, 0.16),
      tilt = range(-0.12, 0.12);
    const c = cos(turn),
      s = sin(turn);
    const levels =
      h < 0.12
        ? [
            [1, -0.17, 0.5],
            [0.73, 0.74, 1],
          ]
        : [
            [0.91, -0.25, 0.37],
            [1, 0.29, 0.67],
            [0.84, 0.78, 0.87],
            [0.59, 0.94, 1],
          ];
    // A tilted mineral lens in the two large stones breaking the pool.
    // Cut the lip inside the old shoulder and taper the vein round the back.
    if (ore) levels.splice(2, 0, [0.91, 0.49, 0.64], [0.94, 0.54, 1], [0.92, 0.59, 0.78]);
    let last;
    for (const [radius, t, k] of levels) {
      const row = count();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n;
        const f = 0.095 * sin(3 * a + phase) + 0.062 * sin(5 * a - phase);
        const r = radius + f;
        const u = w * (r * cos(a) + t * lean),
          v = d * r * sin(a);
        const lens = ore && t > 0.3 && t < 0.7;
        const rise = lens ? 0.096 * cos(a + phase) + 0.036 * sin(2 * a) : 0;
        let color = t > 0.65 ? top : base;
        if (lens)
          color = mix(base, t === 0.54 ? honey : wine, smooth(sin(a + turn) + 0.4 * cos(3 * a), -0.24, 0.9));
        point(
          x + c * u - s * v,
          y + h * (t + rise + radius * tilt * cos(a) + 0.35 * f),
          z + c * v + s * u,
          color,
          k + 0.6 * f,
        );
      }
      if (last !== undefined) belt(last, row, n);
      last = row;
    }
    cap(last, n, point(x + lean * w * c, y + h, z + lean * w * s, top, 1.05));
  }
  function ribbon(nodes, tint, k = 1) {
    // Polylines carry a half width at each knot. Keep even the tips
    // wider than a position unit in the packed field mesh (1/768 tile).
    let prev;
    for (let j = 0; j < nodes.length; j++) {
      const [x, y, z, w] = nodes[j],
        a = nodes[max(0, j - 1)],
        b = nodes[min(nodes.length - 1, j + 1)];
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        s = max(0.0015, w) / hypot(dx, dz);
      const i = point(x - dz * s, y, z + dx * s, tint, k);
      point(x + dz * s, y, z - dx * s, tint, k);
      if (j) quad(prev, i, i + 1, prev + 1);
      prev = i;
    }
  }
  function spark(x, y, z, r, tint, tilt = 0.65) {
    const a = count();
    for (let j = 0; j < 8; j++) {
      const t = (j * PI) / 4,
        l = r * (j % 2 ? 0.22 : j % 4 ? 1.33 : 1);
      point(x + cos(t) * l, y - sin(t) * l * tilt, z + sin(t) * l * (1 - tilt * 0.56), tint, 1.35);
    }
    cap(a, 8, point(x, y + 0.01, z, milk, 2.3));
  }

  // Read the traversal categories independently. 25d..f are solid but
  // crossable on a southward jump. The bridge straddles two elevations.
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const jump = (t) => t >= 0x25d && t <= 0x25f;
  const loose = (t) => t === 0x20e || t === 0x20f || t === 0x21f;
  const reef = (t) => t >= 0x150 && t <= 0x15b;
  const falls = (t) => t === 0x4c || t === 0xb9 || t === 0xb3 || t === 0xbb || t === 0xbc;
  const bridge = (t) => (t >= 0x260 && t <= 0x262) || (t >= 0x268 && t <= 0x26a);
  const wet = (x, z) => {
    if (!inside(x, z)) return false;
    const t = tile(x, z);
    return t < 0x200 || t === 0x280 || t === 0x281 || t === 0x261 || t === 0x269;
  };
  const exits = warps.filter((w) => tile(w.x, w.z) === 0x207 || tile(w.x, w.z) === 0x224);
  const exitPath = (x, z) => exits.some((w) => x === w.x && z > w.z && z <= w.z + 2);
  // In the initial layout the warp from Steven's room is a normal wall.
  // Recess the seal behind its landing tile so a later return is visible.
  const seals = warps.filter((w) => solid(w.x, w.z));
  const open = (x, z) => {
    if (!inside(x, z)) return false;
    const t = tile(x, z);
    return (
      !solid(x, z) ||
      jump(t) ||
      loose(t) ||
      reef(t) ||
      exitPath(x, z) ||
      seals.some((w) => w.x === x && w.z === z)
    );
  };
  const craters = [],
    stairs = [],
    blocks = [],
    pillars = [],
    cascades = [];
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = tile(x, z);
      if (t === 0x282) craters.push([x + 0.5, z + 0.5]);
      if (t === 0x202) stairs.push([x, z]);
      if (loose(t)) blocks.push([x, z]);
      if (t === 0x264 || t === 0x266 || t === 0x24c) {
        const end = t === 0x266 ? 0x276 : t === 0x264 ? 0x274 : 0x25c;
        let j = z;
        while (j < height - 1 && tile(x, j) !== end) j++;
        pillars.push([t === 0x24c ? x : x + 0.5, j + 0.28, t === 0x24c ? 0.44 : 0.86]);
      }
      if (t === 0xbb) {
        let u = x,
          v = z;
        while (tile(u, z) !== 0xbc && u < width - 1) u++;
        while (tile(x, v) !== 0x4c && v < height - 1) v++;
        cascades.push([x - 0.5, u + 0.5, z - 0.5, v + 0.5]);
      }
    }
  // The shoulders of the cave taper down toward the camera. Measure from
  // the entire open side of the rim, including the item and jump approaches.
  function limit(x, z) {
    let high = 5;
    for (let j = floor(z); j >= z - 5; j--)
      for (let i = round(x) - 2; i <= round(x) + 2; i++) {
        if (open(i, j))
          high = min(high, 0.18 + max(0, z - j - 0.38) * 1.05 + max(0, abs(x - i) - 0.43) * 2.65);
      }
    return high;
  }
  function distance(x, z, test, r = 2) {
    let d = r * r;
    for (let i = round(x) - r; i <= round(x) + r; i++)
      for (let j = round(z) - r; j <= round(z) + r; j++) {
        if (!test(i, j)) continue;
        d = min(d, sq(max(abs(x - i) - 0.5, 0)) + sq(max(abs(z - j) - 0.5, 0)));
      }
    return sqrt(d);
  }
  const wall = (x, z) => !open(x, z);
  const land = (x, z) => !wet(x, z);

  // Light washed in through the mouths, thin gold sunbeams through the
  // broken ceiling and a strip of turquoise reflected off each plunge pool.
  const skylights = [
    [2.5, 4.8, 1.1],
    [10.2, 4.6, 1.3],
    [23, 6.4, 2.2],
    [27.6, 5.2, 0.9],
    [2.1, 14, 0.86],
    [26.2, 14.3, 1.35],
    [15, 18, 1.65],
    [12.6, 21.55, 2.1],
    [5.96, 20.8, 1.6],
    [6.5, 26.6, 1.67],
    [13.47, 30.4, 1.07],
    [27.07, 32.43, 1.52],
    [9.1, 34, 2.1],
    [15.2, 35.91, 1.24],
    [7.13, 38.8, 1.1],
  ];
  function light(col, x, y, z) {
    let glow = 0;
    for (const [u, v, r] of skylights) {
      const b = (z - v + 0.33 * y) / r,
        a = (x - u - 0.74 * y) / r + 0.39 * b;
      if (abs(a) > 2 || abs(b) > 2) continue;
      glow +=
        bell(b * 0.88) * (0.58 * bell(a * 1.68) + 0.53 * bell((a + 0.52) * 7) + 0.25 * bell((a - 0.57) * 13));
    }
    for (const w of exits) glow += 1.75 * bell((x - w.x) * 1.12) * bell((z - w.z - 0.45) * 0.78);
    if (glow > 0) add(col, 0xffbf54, glow * (0.23 + 0.34 * col.r));
    for (const [a, b, , v] of cascades) {
      const h = bell(max(0, a - x, x - b) * 0.71) * bell((z - v) * 0.48);
      if (h > 0.001) add(col, 0x1cdedc, 0.33 * h);
    }
    return col;
  }
  // Worn trails carry the two entrances to the bridge, through the scene
  // trigger on the high bank, then branch toward the stairs and ledges.
  const routes = [];
  function route(w, ...nodes) {
    for (let i = 1; i < nodes.length; i++) {
      const [u, v] = nodes[i - 1],
        dx = nodes[i][0] - u,
        dz = nodes[i][1] - v;
      routes.push([u, v, dx, dz, 1 / (dx * dx + dz * dz), w]);
    }
  }
  route(
    0.77,
    [27, 19.8],
    [27, 17.8],
    [24.95, 17.72],
    [22.45, 18.46],
    [18, 18.41],
    [16.21, 18.18],
    [14, 18],
    [14, 19.8],
    [12.19, 20.64],
    [10.09, 21.25],
    [6, 20.83],
    [4.6, 20.32],
    [2.14, 19.49],
    [2, 14],
  );
  route(0.59, [27, 18], [27, 8.1], [27.52, 6], [27, 5]);
  route(0.58, [6.5, 20.8], [6, 22.31], [6, 25.71], [6.67, 27.44], [6.2, 32], [6.75, 36.6], [6, 40.9]);
  route(
    0.68,
    [6.6, 27.52],
    [10, 27.17],
    [13, 28.13],
    [13, 33.81],
    [13.69, 36.14],
    [13, 38.45],
    [10.1, 39.19],
    [6.35, 39],
  );
  route(0.51, [26, 28], [26, 30.48], [26.73, 32.07], [27.89, 34.6], [27, 36.13]);
  route(0.5, [2, 4], [3.87, 4.23], [5, 4]);
  route(0.65, [10, 3], [10.17, 5.67]);
  function groundColor(x, z) {
    let worn = 3;
    for (const [u, v, dx, dz, inv, width] of routes) {
      const t = sat(((x - u) * dx + (z - v) * dz) * inv);
      worn = min(worn, (sq(x - u - dx * t) + sq(z - v - dz * t)) / sq(width));
    }
    const swirl = sin(z * 2.29 + x * 1.62 + 0.71 * sin(z * 4.54)) + cos(4 * x - z * 3.19) * 0.56;
    const speck = hash(x, z) - 0.5;
    const edge = distance(x, z, wall),
      shore = distance(x, z, wet);
    const warm = sin(x * 1.75 + z * 1.1 + swirl) * 0.17 + 0.18 * swirl + 0.24 * speck;
    const dust = mix(z < 25 ? 0xac6051 : 0xc26a44, 0xf5ae5b, 0.48 + warm);
    dust.lerp(paint(0xffce86), 0.69 * (1 - smooth(worn + 0.21 * swirl, 0.04, 1.43)));
    dust.lerp(paint(0x724857), 0.71 * bell(edge * 1.53));
    dust.lerp(paint(0x547177), 0.56 * bell(shore * 3.4));
    for (const [u, v] of craters) {
      const d = hypot(x - u, (z - v) * 1.06);
      if (d < 1.04) dust.lerp(paint(plum), 0.92 * (1 - smooth(d, 0.3, 0.92)));
    }
    for (const [u, v] of blocks) {
      if (abs(x - u) + abs(z - v) < 1.3)
        dust.multiplyScalar(1 - 0.65 * bell(1.65 * hypot(x - u + 0.1, z - v)));
    }
    // The east escarpment occludes the low field sun. Return warm light
    // from the ochre wall to the sheltered side of each path.
    let shadow = 0;
    for (let k = 1; k <= 14; k++) {
      const u = x + 0.4 * k,
        v = z + 0.106 * k;
      if (wall(round(u), round(v))) shadow = max(shadow, smooth(min(limit(u, v), 2.8) - 0.247 * k, -0.2, 1));
    }
    dust.r *= 1 + shadow * 0.97;
    dust.g *= 1 + shadow * 0.25;
    dust.b *= 1 - shadow * 0.22;
    return light(dust.multiplyScalar((0.88 + 0.22 * speck) * (0.46 + 0.54 * smooth(edge, 0, 0.44))), x, 0, z);
  }

  function poolColor(x, z) {
    const edge = distance(x, z, land);
    const chop = 0.21 * sin(5 * x + 7 * z + sin(x * 7)) + 0.12 * sin(x * 8 - z * 13) + 0.22 * hash(x, z);
    const color = mix(trench, 0x137eae, 0.47 + chop + 0.22 * cos(x * 2 + z));
    color.lerp(paint(0x27c7be), 0.84 * bell((edge - 0.36) * 1.54));
    color.lerp(paint(0x163856), 0.8 * bell(edge * 7));
    // Broken turquoise shallows follow the bank on the water mesh itself.
    const shoal = 0.5 + 0.29 * sin(x * 1.81 - z * 2.6) + 0.21 * cos(x * 4.7 + z * 2.13);
    color.lerp(paint(0x84fbd8), 0.63 * shoal * bell((edge - 0.24 - 0.19 * shoal) * 6));
    for (const [a, b, u, v] of cascades) {
      const spread = bell(max(0, a - x, x - b) * 1.34);
      color.lerp(paint(0x34dce1), spread * (0.7 * bell(z - u) + 0.88 * bell(0.79 * (z - v))));
      // The two plunge pools throw a broad, bowed return current. Let
      // the broken crest die into the darker tongue below the spray.
      const s = (x - (a + b) * 0.5) / ((b - a) * 0.5 + 0.48);
      const wake = z - v + 0.84 * s * s + 0.09 * sin(4 * x + z);
      const strength = bell(s * s * 1.34);
      color.lerp(paint(0x175895), 0.78 * strength * bell((wake - 1.55) * 1.72));
      color.lerp(paint(0xa4fff1), strength * (0.49 + 0.28 * shoal) * bell((wake - 1.03) * 5));
    }
    if (x > 18 && x < 22) color.lerp(paint(ink), 0.73 * bell((z - 18.57) * 0.72));
    return color;
  }
  // A common set of knots for rock, sand and water. Round only the exposed
  // corners. Both banks of every narrow stair keep their full separation.
  const cuts = 5,
    knots = new Map();
  function knot(i, j) {
    const key = i + j * 1024;
    if (knots.has(key)) return knots.get(key);
    const u = i / cuts - 0.5,
      v = j / cuts - 0.5;
    let x = u + 0.044 * sin(3 * u + v * 2.67) + 0.024 * cos(v * 7.1 - u * 4);
    let z = v + 0.039 * cos(3.41 * u - 3.08 * v) + 0.018 * sin(v * 11 + u * 8);
    if (!(i % cuts || j % cuts)) {
      const a = i / cuts,
        b = j / cuts;
      const nw = +open(a - 1, b - 1),
        ne = +open(a, b - 1),
        sw = +open(a - 1, b),
        se = +open(a, b);
      const bend = (nw + ne + sw + se) % 2;
      x += 0.107 * bend * (ne + se - nw - sw);
      z += 0.107 * bend * (sw + se - nw - ne);
    }
    const node = { x, z, key };
    knots.set(key, node);
    return node;
  }
  // Pools of starlight are shared by the roof and its luminous inclusions.
  const clusters = [
    [1.3, 1.17],
    [7.3, 0.17],
    [12.6, 1.05],
    [17.4, 0.57],
    [22.2, 1],
    [28.6, 1.01],
    [2.9, 11.19],
    [6.11, 10.58],
    [18.71, 10.9],
    [22.38, 11.52],
    [28.98, 11.13],
    [0.17, 16.14],
    [0.18, 22.4],
    [24.14, 22.15],
    [27.28, 24.12],
    [15.92, 25.36],
    [18.19, 28.53],
    [0.03, 28.85],
    [1.01, 36.66],
    [24.81, 37.46],
    [9.2, 41.54],
    [29.27, 31.65],
    [29.48, 17.21],
    [29.42, 5.85],
    [14.57, 41.52],
  ];
  function ridge(q) {
    if (q.h !== undefined) return q.h;
    const { x, z } = q;
    const swell =
      0.52 * sin(0.95 * x + z * 0.85) + 0.48 * cos(x * 1.87 - z * 0.31) + 0.16 * sin(x * 5.12 - z * 3);
    const inner = distance(x, z, open);
    q.h = min(limit(x, z), 1.74 + 0.59 * swell + inner * 1.53);
    const cut = smooth(q.h, 0.35, 2.57);
    const color = mix(0xb45530, 0xffb643, 0.46 + 0.26 * swell + 0.18 * sin(x * 3 + z * 5));
    color.lerp(paint(0x7d4152), 0.85 * cut);
    const rim = min(x + 1.5, z + 1.5, width + 0.5 - x, height + 0.5 - z);
    q.night = max(smooth(inner + 0.49 * q.h, 0.49, 1.82), 1 - smooth(rim, 0.33, 0.99));
    color.lerp(vaultColor(x, z), q.night);
    q.color = color.multiplyScalar(0.75 + 0.22 * hash(x, z));
    if (q.night > 0.5)
      for (const [u, v] of clusters) {
        const d = sq((x - u) * 0.73) + sq(z - v + 0.31 * (x - u));
        if (d < 3) add(q.color, 0x6c8eee, 0.27 * exp(-2 * d) + 0.69 * exp(-13 * d));
      }
    q.h = -0.55 + (q.h + 0.55) * smooth(rim, 0.08, 1.02);
    return q.h;
  }
  const tide = (x, z) => -0.089 + 0.009 * sin(x * 4 + z * 11) + 0.005 * cos(x * 7 - z * 5);
  function groundVertex(q, type) {
    const key = q.key * 3 + type;
    if (p.shared.has(key)) return p.shared.get(key);
    const { x, z } = q;
    let index;
    if (type === 2) {
      index = point(x, ridge(q), z, q.color);
      if (q.night > 0.08) (p.sky ??= []).push([index, q.night]);
    } else if (type === 1) index = point(x, tide(x, z), z, poolColor(x, z));
    else
      index = point(
        x,
        -0.011 + 0.004 * sin(x * 4 + z * 3) + 0.004 * cos(z * 6 - x * 2),
        z,
        groundColor(x, z),
      );
    p.shared.set(key, index);
    return index;
  }
  function surface(x, z, type) {
    at(x, z, type === 0 ? 1 : 0);
    for (let i = x * cuts; i < (x + 1) * cuts; i++)
      for (let j = z * cuts; j < (z + 1) * cuts; j++) {
        const a = groundVertex(knot(i, j), type),
          b = groundVertex(knot(i, j + 1), type);
        const c = groundVertex(knot(i + 1, j + 1), type),
          d = groundVertex(knot(i + 1, j), type);
        if (hash(i, j) < 0.5) quad(a, b, c, d);
        else quad(b, c, d, a);
      }
  }
  const sides = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  const strata = [
    [-0.15, 0, ink],
    [0.045, 0.085, wine],
    [0.18, 0.13, red],
    [0.24, 0.12, amber],
    [0.27, 0.045, wine],
    [0.33, 0.02, plum],
    [0.46, 0.085, red],
    [0.66, 0.088, 0xd57b38],
    [0.72, 0.115, honey],
    [0.75, 0.02, wine],
    [0.8, -0.014, plum],
    [0.94, 0.055, 0xb4643c],
    [1, 0, amber],
  ];
  const banks = [
    [-0.185, 0.02, ink],
    [-0.095, 0.046, 0x298a89],
    [-0.058, 0.024, wine],
    [-0.016, 0, 0xe59a51],
  ];
  function outcrop(x, z, dx, dz, bank) {
    at(x, z);
    const rows = bank ? banks : strata;
    const first = count();
    for (let i = 0; i <= cuts; i++) {
      const q = knot(
        (x + 0.5 + dx * 0.5) * cuts - (i - cuts * 0.5) * dz,
        (z + 0.5 + dz * 0.5) * cuts + (i - cuts * 0.5) * dx,
      );
      const u = q.x,
        v = q.z,
        h = bank ? 0 : ridge(q);
      const rumple = sin(2 * u + v * 2.35) + 0.53 * sin(u * 5.36 - v * 4.19) + 0.4 * cos(v * 13 + u * 9.2);
      const stain = sin(6 * u + v * 4.31) + 0.68 * cos(u * 1.73 - v * 1.13);
      // Across a joint the pale bedding pinches out, leaving a step in
      // the ironstone. Sample in world space across tile and batch seams.
      const fold = sin(0.97 * u + 0.65 * v + 0.51 * sin(2 * v - u));
      const joint = smooth(abs(sin(1.63 * u - 1.27 * v + 0.37 * rumple)), 0.02, 0.36);
      const seam = smooth(fold + 0.23 * stain, -0.66, 0.82) * joint;
      const end = i === 0 ? -1 : i === cuts ? 1 : 0;
      const corner = end && (!open(x - end * dz, z + end * dx) || open(x + dx - end * dz, z + dz + end * dx));
      for (let j = 0; j < rows.length; j++) {
        const [t, r, hue] = rows[j];
        const bedding = 0.038 * rumple + 0.056 * fold + 0.038 * sin(t * tau) * fold;
        const y = bank || j === 0 ? t : h * (t + sin(t * PI) * bedding);
        let d = r * (0.84 + 0.37 * rumple + 0.29 * sin(j * 1.46 + v * 4 + u * 5));
        const c = paint(hue).clone();
        if (!bank) {
          const relief = smooth(h, 0.38, 1.32) * sin(PI * max(0, t));
          d -= relief * (0.093 * (1 - joint) + 0.057 * seam * (j === 5 || j === 9));
          if (j === 8) c.lerp(paint(0xffedab), seam).lerp(paint(wine), 0.83 * (1 - seam));
          if (j === 3) c.lerp(paint(0xffb55c), joint * (1 - seam));
          c.lerp(paint(0x4e2d56), 0.66 * smooth(y, 0.86, 2.18) + 0.27 * bell(y * 4));
          c.lerp(paint(plum), 0.6 * relief * (1 - joint));
          light(c, u, y, v);
        }
        if (corner) d = 0;
        const k = point(u - d * dx, y, v - d * dz, c, 0.84 + 0.15 * stain + 0.09 * hash(u + j, v));
        if (i && j) quad(k - 1 - rows.length, k - 1, k, k - rows.length);
      }
    }
    // Bridge the last few millimetres where the bank meets the sand.
    if (bank)
      for (let i = 0; i < cuts; i++) {
        const a = first + (i + 1) * rows.length - 1,
          b = a + rows.length;
        const u = p.xyz[a * 3],
          v = p.xyz[a * 3 + 2],
          s = p.xyz[b * 3],
          t = p.xyz[b * 3 + 2];
        quad(
          a,
          b,
          point(s + 0.04 * dx, 0.001, t + 0.04 * dz, honey),
          point(u + 0.04 * dx, 0.001, v + 0.04 * dz, honey),
        );
      }
  }
  const margins = [];
  for (let z = -1; z <= height; z++)
    for (let x = -1; x <= width; x++) {
      if (!open(x, z)) {
        surface(x, z, 2);
        continue;
      }
      const water = wet(x, z);
      surface(x, z, water ? 1 : 0);
      for (const [dx, dz] of sides) {
        const u = x + dx,
          v = z + dz;
        if (wall(u, v)) {
          outcrop(x, z, dx, dz, false);
          margins.push([x, z, dx, dz, water]);
        } else if (water && !wet(u, v)) outcrop(x, z, dx, dz, true);
      }
    }

  // The cutaway vault recedes from red basalt into midnight-blue glass.
  // Concentrate the stars in broken, slightly luminous streams around its rim.
  function vaultColor(x, z) {
    const band = bell(2.2 * sin(0.55 * x + 0.79 * z + 0.54 * sin(z * 0.86)) + 0.47 * sin(2 * x + z));
    const bloom = 0.27 + 0.18 * sin(0.92 * x - z * 0.54) + 0.16 * sin(x * 0.42 + z * 0.26) + 0.48 * band;
    return mix(0x10102b, 0x413476, bloom).lerp(paint(0x23528c), 0.32 * band);
  }
  // Only the outside of the cutaway needs a backing. These sparse,
  // low relief patches can be culled in groups larger than the scenery.
  const backdrop = (x, z) => at(10 * floor(x / 10) + 5, 10 * floor(z / 10) + 5);
  for (let x = -17; x < width + 17; x++)
    for (let z = -17; z < height + 17; z++) {
      if (x >= 0 && z >= 0 && x < width && z < height) continue;
      backdrop(x, z);
      const dot = (u, v) => point(u, -0.49, v, vaultColor(u, v));
      quad(dot(x - 0.5, z - 0.5), dot(x - 0.5, z + 0.5), dot(x + 0.5, z + 0.5), dot(x + 0.5, z - 0.5));
    }
  function starlight(x, y, z, r) {
    const tint = pick([0xb2bdff, 0xf5ddaa, 0x81edff, 0xe5c9ff]);
    if (r > 0.048) spark(x, y, z, r, tint, 0.38);
    else {
      const a = point(x - r, y, z, tint, 1.6);
      point(x, y, z + r, tint, 1.8);
      point(x + r, y, z, tint, 1.2);
      point(x, y, z - r, tint, 2);
      quad(a, a + 1, a + 2, a + 3);
    }
  }
  for (let i = 0; i < 4100; i++) {
    const x = range(-12, width + 12),
      z = range(-13, height + 12);
    if (x >= -1.6 && x <= width + 0.6 && z >= -1.6 && z <= height + 0.6) continue;
    backdrop(x, z);
    starlight(x, -0.47, z, 0.013 + 0.101 * random() ** 6);
  }
  for (const q of knots.values()) {
    if (!(q.night > 0.55) || q.h < 0.47 || hash(q.x, q.z) > 0.103) continue;
    at(q.x, q.z);
    starlight(q.x, q.h + 0.034, q.z, 0.018 + 0.104 * random() ** 5);
  }

  // Reflected bars of skylight on the lake. Omit the surfacing rocks,
  // falls and timber so the strokes can turn with the current there.
  function ripple(x, y, z, w, d, start, sweep, size, c, k = 1) {
    const nodes = [];
    for (let j = 0; j <= 10; j++) {
      const t = j / 10,
        a = start + t * sweep;
      nodes.push([x + w * cos(a), y, z + d * sin(a), size * (0.07 + sin(PI * t))]);
    }
    ribbon(nodes, c, k);
  }
  for (let i = 0; i < 1150; i++) {
    const x = range(5, 29),
      z = range(3.6, 40.5),
      id = tile(round(x), round(z));
    if (!wet(round(x), round(z)) || bridge(id) || falls(id) || reef(id)) continue;
    at(x, z);
    const length = min(distance(x, z, land, 1) * 0.84, range(0.1, 0.54));
    if (length < 0.09) continue;
    const tone = pick([0x339ebb, 0x65eee0, 0x1387aa, 0x67d8ee, 0xfdd892]);
    const bend = range(-0.065, 0.065);
    const size = range(0.009, 0.026);
    ribbon(
      [
        [x - length, -0.069, z + bend, 0.001],
        [x - length * 0.28, -0.066, z, size],
        [x + length * 0.4, -0.065, z + bend * 0.32, size * 0.8],
        [x + length, -0.067, z + 0.03, 0.001],
      ],
      tone,
    );
    if (random() < 0.34) {
      ribbon(
        [
          [x - 0.22 * length, -0.068, z + 0.083, 0.002],
          [x + 0.36 * length, -0.067, z + 0.079, 0.014],
          [x + 0.77 * length, -0.067, z + 0.085, 0.002],
        ],
        ice,
      );
    }
    if (random() < 0.12) spark(x, -0.046, z, range(0.032, 0.084), milk);
  }
  // Foam is a lobe with a cool undercurl, not a stack of white spheres.
  function froth(x, y, z, r, k) {
    const a = count(),
      n = 8;
    for (let i = 0; i < n; i++) {
      const t = (tau * i) / n;
      point(x + r * cos(t), y, z + 0.69 * r * sin(t), 0x47dedd, k * 0.8);
    }
    for (let i = 0; i < n; i++) {
      const t = (tau * i) / n;
      point(
        x + r * 0.77 * cos(t),
        y + r * (0.37 + 0.21 * cos(t * 3 + x)),
        z + r * (0.38 * sin(t) - 0.17),
        ice,
        k,
      );
    }
    belt(a, a + n, n);
    cap(a + n, n, point(x, y + 0.65 * r, z - 0.23 * r, 0xfaffff, k * 1.38));
  }
  function drop(x, y, z, r, c) {
    const a = count();
    for (let j = 0; j < 4; j++) point(x + r * cos((j * PI) / 2), y, z + r * sin((j * PI) / 2), c, 1.3);
    cap(a, 4, point(x, y + 1.54 * r, z - 0.24 * r, milk, 1.75));
    const tip = point(x, y - 1.24 * r, z + 0.35 * r, c, 0.7);
    for (let i = 0; i < 4; i++) p.idx.push(a + i, a + ((i + 1) % 4), tip);
  }

  // Fold the falls over a pair of dark ribs at either end of the lip.
  // Keep the central curtain on the field plane for Waterfall travel.
  // A long broken highlight follows each flute past its curl into the spray.
  function cascade(a, b, u, v) {
    const span = b - a,
      len = v - u;
    // Keep airborne droplets just off the centre line of a climb.
    const clear = (t) => (abs(t - round(t)) < 0.065 ? round(t) + 0.067 : t);
    function sheet(s, t) {
      const x = a + s,
        edge = min(s, span - s),
        width = smooth(edge, 0, 0.51);
      const phase = sin(s * 12.4 + 1.29 * sin(s * 5)) + 0.46 * sin(s * 25 + 4 * t);
      const drift = (0.095 * sin(4 * s + 2 * t) + 0.038 * sin(9 * s + 6 * t)) * sin(PI * t) * width;
      const crest = bell((t - 0.064) * 11);
      const roll = 0.053 * crest + 0.026 * sin(t * 10 + s * 1.24) * bell((t - 0.32) * 3);
      const y =
        -0.024 +
        roll +
        0.017 * phase +
        0.029 * bell((t - 0.91) * 17) +
        (0.93 + 0.19 * sin(8 * t + s)) * bell(edge * 5.7) * (1 - smooth(t, 0.22, 0.99));
      return [x + drift, y, u + t * len + 0.12 * sin(2.93 * s + 3 * t) + 0.045 * phase];
    }
    const bands = span * 10,
      steps = round(len * 5);
    for (let i = 0; i < bands; i += 10) {
      at(a + i / 10 + 0.5, (u + v) * 0.5);
      const first = count();
      for (let j = i; j <= i + 10; j++)
        for (let k = 0; k <= steps; k++) {
          const t = k / steps,
            s = j / 10;
          const f =
            0.5 +
            0.23 * sin(12 * s + sin(4.3 * s)) +
            0.16 * cos(s * 5.76 + t * 2) +
            0.16 * sin(25 * s + t * 3);
          const c = mix(0x1b59a8, 0x32e2e7, f);
          c.lerp(
            paint(ice),
            sat(
              0.55 * bell((t - 0.07) * 12) +
                0.84 * bell((t - 0.976) * 7) +
                0.51 * bell((t - 0.31 - 0.14 * cos(s)) * 5) * f +
                0.063 * sin(14 * s - 17 * t),
            ),
          );
          const m = point(...sheet(s, t), c);
          if (m > first + steps && k) quad(m - 2 - steps, m - 1 - steps, m, m - 1);
        }
    }
    for (let j = 0; j < span * 18; j++) {
      const s = range(0.075, span - 0.075);
      const start = range(0.01, 0.88),
        end = min(0.988, start + range(0.08, 0.61));
      const nodes = [],
        w = range(0.009, 0.049);
      at(a + s, u + len * (start + end) * 0.5);
      for (let k = 0; k <= 8; k++) {
        const [x, y, z] = sheet(s, start + ((end - start) * k) / 8);
        nodes.push([x, y + 0.036, z, w * (0.035 + sin((PI * k) / 8))]);
      }
      ribbon(nodes, pick([0x55dcea, 0x93ffff, ice, milk, 0x227cc6]), range(0.83, 1.37));
    }
    for (let i = 0; i < span * 4; i++) {
      const s = 0.12 + i / 4;
      at(a + s, u);
      const [x, y, z] = sheet(s, 0.039);
      ripple(x, y + 0.054, z, range(0.13, 0.36), 0.095, 0.38, 2.25, 0.024, ice, 1.4);
      if (random() < 0.4) drop(x, y + 0.17, z + 0.13, range(0.016, 0.043), ice);
    }
    for (let i = 0; i < span * 12; i++) {
      const s = range(0.05, span - 0.05),
        x = a + s,
        z = v + 0.18 * sin(s * 4.1) + 0.13 * cos(6.9 * s);
      at(x, z);
      const r = range(0.086, 0.261);
      froth(x, -0.035, z + range(-0.29, 0.29), r, range(0.85, 1.28));
      if (i % 3 === 0) {
        ripple(x, -0.044, z, r * 2.4, r * 1.68, 0.17, 2.6, 0.036, ice, 1.4);
        ripple(x, -0.055, z + 0.071, r * 2.99, r * 2.14, 0.31, 2.32, 0.023, 0x38d9ec);
      }
      if (i % 2 === 0) {
        const dx = range(-0.21, 0.21),
          h = range(0.21, 0.58);
        for (let j = 1; j <= 3; j++) {
          const u = x + dx * j * 0.54,
            w = z + j * 0.098;
          drop(clear(u), h * sin(0.86 * j), clear(w), r * range(0.069, 0.173), ice);
        }
      }
    }
  }
  for (const args of cascades) cascade(...args);
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const t = tile(x, z);
      if (t !== 0x150 && t !== 0x15a) continue;
      const u = x + 0.5,
        v = z + 0.49;
      at(u, v);
      for (let j = 0; j < 4; j++)
        ripple(
          u,
          -0.048,
          v,
          0.88 + 0.07 * j,
          0.71 + 0.07 * j,
          range(-1, 0.5),
          range(1.81, 4.97),
          0.026,
          j === 1 ? ice : 0x31cdd8,
        );
      for (let i = 0; i < 7; i++) {
        const a = (tau * i) / 7;
        rock(u + 0.59 * cos(a), -0.14, v + 0.54 * sin(a), 0.38, range(0.19, 0.42), 0.32, trench, 0x467891, a);
      }
      rock(u, -0.15, v, 0.8, 0.76, 0.69, 0x1e335a, 0x40688b, angle(), 8, true);
      rock(u - 0.17, 0.09, v - 0.08, 0.46, 0.76, 0.39, 0x333056, 0x748398, -0.41, 8, true);
      rock(u + 0.36, 0.19, v + 0.26, 0.26, 0.51, 0.26, 0x492e51, 0xb36142, 0.52);
      for (let i = 0; i < 10; i++) {
        const a = angle();
        froth(u + 0.85 * cos(a), -0.061, v + 0.73 * sin(a), range(0.065, 0.184), 1);
      }
    }

  // Ribs of calcite on the sulphur terraces. Their changing scallops
  // follow each continuous group of south-facing jump behaviours.
  function ledge(left, right, z) {
    const len = right - left,
      n = 8 * len;
    const levels = [
      [-0.97, -0.035, red],
      [-0.57, 0.028, 0xf7b05b],
      [-0.44, 0.082, 0xf8bd58],
      [-0.34, 0.15, 0xffd769],
      [-0.24, 0.163, butter],
      [-0.18, 0.126, 0xf7a347],
      [-0.16, 0.074, 0x8c3749],
      [-0.055, 0.046, 0x753753],
      [0.055, 0.039, 0xb55a55],
      [0.078, 0.052, 0xf59755],
      [0.156, 0.029, 0x5a304f],
      [0.28, 0.002, plum],
      [0.39, -0.027, wine],
    ];
    at((left + right) / 2, z);
    const pitch = levels.length;
    for (let i = 0; i <= n; i++) {
      const x = left + (len * i) / n;
      const wave = 0.069 * cos(x * 3.51) + 0.059 * sin(x * 5.52 + z) + 0.026 * sin(x * 11.13);
      const side = min(i, n - i) / 8;
      const bow = 0.185 * sin((i * PI) / n) - 0.26 * bell(side * 3.9);
      const drip = hash(i, z);
      for (let j = 0; j < pitch; j++) {
        const [d, y, c] = levels[j];
        const v = z + d + bow + wave * (0.83 + 0.24 * sin(x + j * 0.95));
        const h = y * (0.76 + 0.23 * drip + 0.15 * cos(6.3 * x + z)) + 0.006 * sin(7 * x + j);
        const b = point(
          x,
          h,
          v,
          c,
          (0.75 + 0.22 * drip + 0.07 * sin(x * 5)) * (0.7 + 0.3 * smooth(side, 0, 0.35)),
        );
        if (i && j) quad(b - pitch - 1, b - pitch, b, b - 1);
      }
    }
    for (let i = 0; i < len * 2; i++) {
      const x = range(left + 0.16, right - 0.16),
        v = z - 0.57 + 0.15 * sin(((x - left) * PI) / len);
      rock(
        x,
        0.017,
        v,
        range(0.1, 0.28),
        range(0.012, 0.064),
        0.093,
        red,
        pick([honey, amber, butter]),
        range(-0.35, 0.35),
        6,
      );
    }
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (!jump(tile(x, z))) continue;
      const left = x - 0.5;
      while (x < width && jump(tile(x, z))) x++;
      ledge(left, x - 0.5, z);
    }
  // The eroded rims of the five old impacts are flush enough to walk
  // across. Leave the broad central one clear for the Cozmo scene.
  for (const [x, z] of craters) {
    at(x, z);
    const n = 32,
      first = count();
    for (const [r, y, c] of [
      [0.2, 0.003, ink],
      [0.31, 0.012, plum],
      [0.43, 0.026, 0x65394c],
      [0.51, 0.08, 0xd28443],
      [0.57, 0.092, butter],
      [0.64, 0.06, amber],
      [0.82, -0.024, wine],
    ]) {
      const b = count();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          f = hash(i, x + z);
        const d = r * (0.93 + 0.095 * f + 0.046 * sin(5 * a + z)) + 0.012 * sin(3 * a);
        point(x + d * cos(a), y * (0.53 + 0.76 * f), z + d * sin(a) * 0.86, c, 0.64 + 0.43 * f);
      }
      if (b !== first) belt(b, b - n, n);
    }
    cap(first, n, point(x, 0.002, z, 0x251f37));
    for (let i = 0; i < 21; i++) {
      const a = (tau * (i + 0.24 * random())) / 21;
      const r = range(0.58, 0.74);
      rock(
        x + r * cos(a),
        0.007,
        z + 0.86 * r * sin(a),
        range(0.114, 0.239),
        range(0.026, 0.105),
        0.088,
        wine,
        pick([0xc68056, 0xfaba70, 0xcd8151]),
        a,
        6,
      );
    }
    for (let i = 0; i < 12; i++) {
      const a = angle(),
        r = range(0.05, 0.4);
      rock(
        x + r * cos(a),
        0.012,
        z + r * 0.82 * sin(a),
        range(0.039, 0.123),
        range(0.018, 0.067),
        0.054,
        ink,
        pick([0x563657, 0x61405e, 0xa46750, 0x408281]),
        a,
        5,
      );
    }
  }

  // Soft octagonal tread, with a separate narrow sun-facing arris.
  function tread(x, y, z, w, d, h, c, turn = 0) {
    const a = cos(turn),
      b = sin(turn);
    const outline = [
      [-0.86, -1],
      [0.85, -1],
      [1, -0.63],
      [1, 0.66],
      [0.89, 1],
      [-0.82, 1],
      [-1, 0.57],
      [-1, -0.68],
    ];
    let last;
    for (const [r, t, k] of [
      [1, -1, 0.38],
      [1, -0.28, 0.66],
      [0.93, 0, 1],
    ]) {
      const row = count();
      for (const [u, v] of outline)
        point(
          x + r * (u * w * a - v * d * b),
          y + h * t,
          z + r * (u * w * b + v * d * a),
          c,
          k * (1 - 0.075 * v + 0.047 * u),
        );
      if (last !== undefined) belt(last, row, 8);
      last = row;
    }
    cap(last, 8, point(x, y + 0.002, z, c));
  }
  for (const [x, z] of stairs) {
    at(x, z);
    const continuous = tile(x, z - 1) === 0x202;
    for (let i = 0; i < 4; i++) {
      const v = z - 0.38 + 0.25 * i,
        h = 0.016 + 0.009 * (3 - i);
      tread(x, h, v, 0.462, 0.123, 0.102, pick([0xd18251, 0xc37248, 0xe59754]), range(-0.028, 0.028));
      ribbon(
        [
          [x - 0.39, h + 0.007, v + 0.081, 0.006],
          [x - 0.12, h + 0.009, v + 0.076, 0.018],
          [x + 0.39, h + 0.007, v + 0.081, 0.008],
        ],
        0xffcf79,
      );
      for (const s of [-1, 1]) {
        const y = range(0.081, 0.148) + (i === 0 && !continuous ? 0.053 : 0);
        rock(x + s * 0.49, -0.042, v, 0.112, y + 0.064, 0.181, wine, 0xe19a53, 0.07 * s, 6);
      }
    }
  }
  for (const [x, z] of blocks) {
    at(x, z);
    const t = tile(x, z);
    rock(x - 0.01, -0.047, z + 0.045, 0.466, 0.35, 0.414, plum, red, -0.24);
    rock(x - 0.092, 0.043, z - 0.04, 0.404, t === 0x21f ? 0.75 : 0.56, 0.32, wine, 0xce7739, 0.31);
    rock(x + 0.247, 0.044, z + 0.12, 0.264, 0.36, 0.24, 0x663442, 0xea9e52, -0.49);
    rock(x - 0.31, 0.008, z + 0.23, 0.21, 0.22, 0.175, plum, amber, 0.21);
  }

  // Swept sections for rolled log ends, brass hoops, lashings and rope.
  function rod(a, b, r, c, n = 8, end = r) {
    const dir = new T.Vector3().subVectors(new T.Vector3(...b), new T.Vector3(...a)).normalize();
    const u = (abs(dir.y) > 0.91 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)).cross(dir).normalize();
    const v = u.clone().cross(dir);
    const start = count();
    for (const [node, radius] of [
      [a, r],
      [b, end],
    ]) {
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n,
          a = radius * cos(t),
          b = radius * sin(t);
        const dy = u.y * a + v.y * b;
        point(
          node[0] + u.x * a + v.x * b,
          node[1] + dy,
          node[2] + u.z * a + v.z * b,
          c,
          0.88 + (0.28 * dy) / radius,
        );
      }
    }
    belt(start, start + n, n);
    cap(start + n, n, point(...b, c));
    const bottom = point(...a, c, 0.72);
    for (let j = 0; j < n; j++) p.idx.push(start + j, start + ((j + 1) % n), bottom);
  }
  // A lashed log crossing. Keep both deck tiles and the three columns
  // of the underpass visible. No raised rail across the surf line.
  function crossing(x, z) {
    at(x + 2, z + 0.5);
    const l = x - 0.41,
      r = x + 4.41;
    for (const s of [-1, 1]) {
      const v = z + 0.5 + 0.77 * s;
      rod([l, -0.098, v], [r, -0.098, v], 0.102, 0x733a35, 9);
    }
    for (let i = 0; i < 17; i++) {
      const u = l + 0.14 + ((r - l - 0.28) * i) / 16;
      const v = z - 0.49 + range(-0.04, 0.04),
        w = z + 1.5 + range(-0.04, 0.048);
      const hue = pick([0xb55b30, 0xcd7342, 0xaf5530, 0xa85334, 0xc8733e]);
      rod([u, -0.11, v], [u, -0.104, w], 0.14, hue, 12);
      rod([u, -0.105, w], [u, -0.105, w + 0.012], 0.107, 0xf5a960, 10);
      rod([u, -0.105, w + 0.012], [u, -0.105, w + 0.019], 0.053, 0x8a462d, 8);
      for (let j = 0; j < 3; j++) {
        const t = range(v + 0.17, w - 0.41),
          xx = u + range(-0.058, 0.058);
        ribbon(
          [
            [xx, 0.032, t, 0.002],
            [xx + 0.011, 0.036, t + 0.15, 0.012],
            [xx, 0.036, t + 0.42, 0.002],
          ],
          j === 1 ? 0x803925 : 0xf8a157,
        );
      }
      for (const h of [v + 0.17, w - 0.17]) {
        rod([u, -0.096, h - 0.019], [u, -0.096, h + 0.019], 0.15, 0x603335, 10);
        rod([u, -0.096, h + 0.021], [u, -0.096, h + 0.047], 0.152, 0xf6bb66, 10);
      }
    }
    for (const s of [-1, 1]) {
      const v = z + 0.5 + 0.997 * s;
      for (const u of [x, x + 4]) {
        rod([u, -0.23, v], [u, 0.55, v], 0.135, 0x77302a, 9, 0.12);
        for (const y of [0.13, 0.33, 0.393, 0.49])
          rod([u, y, v], [u, y + 0.043, v], 0.143, y > 0.45 ? honey : 0xffd079, 10);
        rod([u, 0.54, v], [u, 0.59, v], 0.108, 0xe7994b, 9, 0.086);
      }
      const anchor = (t) => [x + 4 * t, 0.075 + 0.293 * (2 * t - 1) ** 4, v + 0.042 * s * sin(PI * t)];
      for (let j = 0; j < 12; j++) rod(anchor(j / 12), anchor((j + 1) / 12), 0.032, 0xf5af5f, 6);
    }
  }
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      if (tile(x, z) === 0x260) crossing(x, z);
    }

  // Calcite fluting at the original column bases. Broken vertical facets
  // flare towards the foot, catching alternating stripes of gold and rust.
  function organ(x, z, w, h, y = 0, shade = false) {
    const sides = 9,
      phase = angle(),
      lean = range(-0.22, 0.22);
    const levels = [
      [-0.17, 1.24, wine],
      [0.075, 1.32, red],
      [0.14, 1.15, amber],
      [0.18, 0.92, honey],
      [0.24, 0.8, red],
      [0.63, 0.71, honey],
      [0.86, 0.74, amber],
      [0.963, 0.65, gold],
      [1, 0.47, butter],
    ];
    let last;
    for (const [t, r, c] of levels) {
      const row = count();
      for (let i = 0; i < sides; i++) {
        const a = (tau * i) / sides,
          age = hash(i, phase),
          d = w * r * (0.8 + 0.32 * age);
        const u = x + d * cos(a) + lean * t * w,
          v = z + d * sin(a) * 0.84 - 0.28 * w * t;
        const b = y + h * (t + 0.055 * sin(a * 3 + phase) + 0.03 * cos(6 * a - phase));
        const tint = mix(
          c,
          shade ? 0x3b2948 : 0x953e36,
          (shade ? 0.42 : 0.14) + 0.61 * sq(sin(3 * a + phase)) + 0.22 * smooth(b, 1.9, 3.32),
        );
        point(u, b, v, tint, 0.55 + 0.63 * age);
      }
      if (last !== undefined) belt(last, row, sides);
      last = row;
    }
    cap(last, sides, point(x + lean * w, y + h, z - 0.24 * w, shade ? wine : honey, 0.81));
  }
  for (const [x, z, r] of pillars) {
    at(x, z);
    const height = min(limit(x, z), range(2.49, 3.36));
    const n = r > 0.6 ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const s = (i / (n - 1)) * 2 - 1;
      const u = x + s * r * 0.82,
        v = z + 0.184 + 0.074 * (1 - s * s);
      organ(
        u,
        v,
        r * range(0.29, 0.43) * (n === 3 ? 1.55 : 1),
        min(limit(u, v), height * range(0.72, 1.12)),
        0,
        i === 0,
      );
    }
    for (let i = 0; i < 6; i++) {
      const u = x + range(-r, r);
      rock(u, -0.092, z + 0.24, r * 0.31, range(0.21, 0.43), r * 0.264, wine, 0xe69b42, angle());
    }
  }

  // The two open mouths share the same folded arch as the sealed
  // Steven entrance. Recess the throat entirely north of the warp.
  function mouth(x, z, sealed) {
    at(x, z);
    const v = z - 0.32,
      segments = 16;
    const back = (a, r, t) => [
      x + r * 0.69 * cos(a),
      -0.032 + r * 1.49 * sin(a) ** 0.68,
      v + t + 0.38 * r * sq(cos(a)),
    ];
    const center = point(x, 0.06, v - 0.04, 0x100e22);
    const profiles = [
      [0.48, -0.026, 0x0e0e21],
      [0.93, 0.001, 0x1a1227],
      [1, 0.031, plum],
      [1.06, 0.084, 0xd07232],
      [1.12, 0.112, 0xffd573],
      [1.18, 0.095, amber],
      [1.29, 0.012, wine],
      [1.43, -0.21, red],
    ];
    let last;
    for (const [r, t, c] of profiles) {
      const row = count();
      for (let i = 0; i <= segments; i++) {
        const a = (PI * i) / segments,
          k = hash(i, x);
        const pos = back(a, r * (0.96 + 0.07 * k), t + 0.024 * k);
        const id = point(...pos, sealed && r < 1 ? mix(plum, wine, 0.66 * k) : c, 0.78 + 0.38 * k);
        if (i) {
          if (last === undefined) p.idx.push(center, id - 1, id);
          else quad(last + i - 1, id - 1, id, last + i);
        }
      }
      last = row;
    }
    for (const side of [-1, 1]) {
      organ(x + side * 0.88, v + 0.76, 0.26, 1.56, 0, true);
      organ(x + side * 0.71, v + 0.81, 0.166, 1.22);
      rock(x + side * 0.76, -0.04, v + 0.89, 0.327, 0.41, 0.22, wine, amber, angle());
    }
    if (sealed) {
      for (let i = -1; i <= 1; i++)
        rock(x + i * 0.364, -0.035, v + 0.009, 0.298, 1.32 - 0.34 * abs(i), 0.129, plum, 0xa75535, 0.07);
      const chip = [
        [0, 0.13],
        [-0.16, 0.46],
        [0.07, 0.65],
        [-0.04, 0.93],
        [0.17, 1.28],
      ];
      for (let j = 1; j < chip.length; j++)
        rod(
          [x + chip[j - 1][0], chip[j - 1][1], v + 0.146],
          [x + chip[j][0], chip[j][1], v + 0.146],
          0.014,
          gold,
          5,
        );
    } else {
      for (let i = 0; i < 3; i++)
        tread(
          x,
          0.018 - i * 0.009,
          v + 0.08 + i * 0.197,
          0.57 - i * 0.037,
          0.109,
          0.064,
          [0x432842, 0x8b5044, 0xc17a43][i],
          0.02 * sin(i),
        );
    }
  }
  // Copper rungs curve over the lip and vanish down a basalt well.
  function shaft(x, z) {
    at(x, z);
    const center = point(x, 0.002, z, 0x090921),
      n = 18;
    let last;
    for (const [r, h, c] of [
      [0.3, 0.004, ink],
      [0.39, 0.021, plum],
      [0.442, 0.097, 0xa75737],
      [0.513, 0.117, honey],
      [0.572, 0.046, red],
      [0.642, -0.02, wine],
    ]) {
      const row = count();
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          d = r * (1 + 0.03 * sin(3 * a));
        const i = point(x + d * cos(a), h, z + 0.9 * d * sin(a), c, 0.8 + 0.2 * cos(a * 6));
        if (last !== undefined) {
          const m = (j + 1) % n;
          quad(i, last + j, last + m, row + m);
        }
      }
      if (last === undefined) cap(row, n, center);
      last = row;
    }
    for (const side of [-1, 1]) {
      const u = x + 0.21 * side;
      const rail = [
        [u, 0.039, z - 0.1],
        [u, 0.31, z - 0.321],
        [u, 0.363, z - 0.43],
        [u, 0.287, z - 0.526],
        [u, 0.033, z - 0.55],
      ];
      for (let i = 1; i < rail.length; i++) rod(rail[i - 1], rail[i], 0.036, gold);
      rod([u, 0.052, z + 0.23], [u, 0.03, z - 0.14], 0.027, 0xa36639);
    }
    for (let j = 0; j < 5; j++) {
      const v = z - 0.28 + 0.119 * j;
      const h = [0.25, 0.107, 0.063, 0.054, 0.049][j];
      rod([x - 0.215, h, v], [x + 0.215, h, v], 0.026, j < 2 ? butter : 0xca8042);
    }
  }
  for (const w of warps) {
    const { x, z } = w,
      id = tile(x, z);
    if (id === 0x20d) shaft(x, z);
    else if (id === 0x24e || solid(x, z)) mouth(x, z, solid(x, z));
    else {
      at(x, z + 1);
      for (const s of [-1, 1]) {
        organ(x + s * 0.92, z + 0.96, 0.33, 0.94);
        rock(x + s * 0.796, -0.04, z + 0.55, 0.29, 0.4, 0.28, red, honey, -s * 0.29);
        organ(x + s * 0.64, z + 1.59, 0.197, 0.75);
      }
      for (let i = 0; i < 7; i++) {
        const v = z + 0.34 + i * 0.284;
        const sun = mix(0xd17634, 0xfff8af, i * 0.22).multiplyScalar(1 + 1.14 * smooth(i, 2, 6));
        tread(x, 0.012, v, 0.544, 0.155, 0.07, sun);
      }
      for (const v of [z - 0.14, z + 0.111]) {
        ribbon(
          [
            [x - 0.31, 0.028, v, 0.028],
            [x, 0.029, v + 0.148, 0.049],
            [x + 0.31, 0.028, v, 0.028],
          ],
          butter,
          1.48,
        );
      }
      for (let j = 0; j < 19; j++)
        drop(x + range(-0.51, 0.51), range(0.08, 0.67), z + range(0.48, 1.93), range(0.012, 0.029), gold);
    }
  }

  // Fluted outriggers frame the lips and hide the seam between the
  // ground-bound stream and the more vertical cascades at its sides.
  for (const [a, b, u, v] of cascades)
    for (const s of [-1, 1]) {
      const x = s < 0 ? a : b;
      at(x, u);
      for (let j = 0; j < 4; j++) {
        const dx = range(0.21, 0.68);
        organ(
          x + s * dx,
          u + 0.42 * j,
          range(0.22, 0.4),
          min(2.3 - 0.33 * j, limit(x + s * dx, u + 0.42 * j)),
        );
      }
      at(x, v);
      rock(x + 0.17 * s, -0.14, v - 0.13, 0.47, 0.6, 0.44, plum, 0x92726a, 0.47);
      rock(x - 0.048 * s, -0.163, v + 0.23, 0.33, 0.41, 0.29, 0x26455a, 0x539687);
    }

  // Broken pieces of columnar lava along the banks. The facet heights
  // vary together across the split, giving the talus a common grain.
  function basalt(x, y, z, w, h, d, turn, base, crown) {
    const a = cos(turn),
      b = sin(turn),
      n = 7,
      lean = range(-0.24, 0.24),
      pitch = range(-0.17, 0.15);
    const cut = range(-0.25, 0.25),
      phase = angle();
    const bottom = count();
    for (const [e, r, k] of [
      [-0.39, 0.82, 0.46],
      [0.34, 1, 0.77],
      [0.88, 0.84, 0.9],
      [1, 0.61, 1],
    ]) {
      const row = count();
      for (let j = 0; j < n; j++) {
        const t = (tau * j) / n + phase;
        const R = r * (0.85 + 0.28 * hash(j, phase));
        const u = R * cos(t),
          v = R * sin(t);
        const lx = w * (u + lean * e),
          lz = d * (v + pitch * e);
        point(
          x + lx * a - lz * b,
          y + h * (e + cut * u + 0.09 * v),
          z + lx * b + lz * a,
          e > 0.89 ? crown : base,
          k * (0.87 + 0.16 * cos(3 * t)),
        );
      }
      if (row > bottom) belt(row - n, row, n);
    }
    cap(
      bottom + 3 * n,
      n,
      point(x + lean * w * a - pitch * d * b, y + h, z + lean * w * b + pitch * d * a, crown),
    );
  }
  // Pointed quartz clusters with distinct prism normals, cool inclusions
  // and an almost white reflection on just one face.
  const aquamarine = [0x194766, 0x16bfb2, 0x80ffe5, 0xd1fffb];
  const citrine = [0x903232, 0xff8917, 0xffd53b, 0xfffaab];
  const violet = [0x412b82, 0x7060e9, 0xcfa5ff, 0xffdbff];
  function prism(x, y, z, r, h, u, v, palette) {
    const phase = angle();
    for (let i = 0; i < 5; i++) {
      const a = phase + (tau * i) / 5,
        b = a + tau / 5;
      const k = 0.5 + 0.5 * sq(cos(a - 0.61));
      const first = count();
      for (const [t, s, c] of [
        [0, 0.81, 0],
        [0.22, 1, 1],
        [0.72, 0.93, 2],
      ]) {
        for (const q of [a, b])
          point(
            x + r * s * cos(q) + u * t,
            y + h * t,
            z + r * s * sin(q) + v * t,
            palette[c],
            k * (q === a ? 0.74 : 1.19),
          );
        const j = count() - 2;
        if (j > first) quad(j - 2, j, j + 1, j - 1);
      }
      const tip = point(x + u, y + h, z + v, palette[3], 1.61);
      p.idx.push(first + 4, tip, first + 5);
    }
  }
  function vein(x, y, z, size, palette) {
    at(x, z);
    basalt(x, y - 0.04, z, 0.43 * size, 0.24 * size, 0.33 * size, angle(), plum, palette[0]);
    for (let i = -2; i <= 2; i++) {
      const h = size * (i === 0 ? 1 : range(0.34, 0.73));
      const u = x + i * 0.106 * size,
        v = z + (abs(i) === 1 ? 0.127 : -0.061) * size;
      prism(
        u,
        y,
        v,
        size * (i === 0 ? 0.125 : 0.094),
        h,
        (0.13 * i - 0.12) * size,
        range(-0.09, 0.09) * size,
        palette,
      );
    }
    spark(x - 0.121 * size, y + size, z - 0.05 * size, 0.096 * size, palette[3]);
    for (let i = 0; i < 7; i++) {
      drop(
        x + range(-0.48, 0.49) * size,
        y + range(0.21, 1.18) * size,
        z + 0.13 * size,
        range(0.009, 0.024) * size,
        palette[2],
      );
    }
  }
  // Ferns stay in damp pockets. Curl each leaf around its own midrib,
  // with the narrow, younger leaves catching the limestone reflections.
  function tuft(x, y, z, r, bloom) {
    const turn = angle();
    for (let j = 0; j < 9; j++) {
      const a = turn + 2.4 * j,
        dx = cos(a),
        dz = sin(a);
      const w = r * range(0.098, 0.204),
        h = r * range(0.67, 1.28);
      const len = r * (0.39 + 0.078 * j),
        bright = pick([0x38b07c, 0x9fca51, 0x5dc576, 0x55c389]);
      const first = count();
      for (const t of [0, 0.43, 0.77, 1]) {
        const d = len * t ** 1.42,
          lift = h * (1.84 * t - (0.72 + 0.098 * j) * t * t);
        const u = x + d * dx,
          v = z + d * dz,
          breadth = max(0.002, w * (0.05 + sin(t * PI)));
        const c = mix(0x0e4349, bright, t);
        const a = point(u - dz * breadth, y + lift, v + dx * breadth, c, 0.87);
        point(u, y + lift + 0.48 * breadth, v, c, 1.31);
        point(u + dz * breadth, y + lift, v - dx * breadth, c, 0.71);
        if (a !== first) {
          quad(a - 3, a, a + 1, a - 2);
          quad(a - 2, a + 1, a + 2, a - 1);
        }
      }
    }
    if (!bloom) return;
    for (let j = 0; j < 3; j++) {
      const a = turn + 2.1 * j,
        u = x + r * 0.32 * cos(a),
        v = z + r * 0.32 * sin(a),
        h = y + r * range(0.81, 1.31);
      rod([x, y, z], [u, h, v], 0.013, fern, 4);
      const first = count();
      for (let i = 0; i < 10; i++) {
        const t = (tau * i) / 10,
          l = r * (i % 2 ? 0.081 : 0.19);
        point(u + l * cos(t), h + l * 0.41, v + l * sin(t), j === 0 ? 0xffcd63 : 0xff8353);
      }
      cap(first, 10, point(u, h + 0.011, v, butter, 1.4));
      drop(u, h + 0.027, v, 0.015, gold);
    }
  }

  const nearDoor = (x, z) => warps.some((w) => abs(w.x - x) < 0.73 && abs(z - w.z) < 1.76);
  for (const [x, z, dx, dz, water] of margins) {
    const along = range(-0.24, 0.24);
    const u = x + 0.57 * dx - along * dz,
      v = z + 0.57 * dz + along * dx;
    if (nearDoor(u, v) || bridge(tile(x, z)) || exitPath(x, z)) continue;
    const h = limit(u, v);
    const turn = Math.atan2(-dx, dz);
    at(u, v);
    const ash = pick([0x643a49, 0x6f3844, 0x954039, 0xa74935]);
    const crown = pick([0xd08851, 0xf8b646, 0xd98236, 0xb56139]);
    const wetShade = water && random() < 0.57;
    const d = range(0.144, 0.319);
    const y = water ? -0.14 : -0.034;
    const bulky = random() < 0.45;
    if (random() < 0.88) {
      const big = min(h * 0.79, bulky ? range(0.52, 1.22) : range(0.2, 0.51));
      basalt(
        u,
        y,
        v,
        range(0.36, 0.72),
        big,
        d,
        turn + range(-0.16, 0.21),
        wetShade ? 0x543650 : ash,
        wetShade ? 0x70677c : crown,
      );
      const s = range(-0.35, 0.35);
      basalt(
        u - 0.135 * dx + s * dz,
        y,
        v - 0.135 * dz - s * dx,
        range(0.18, 0.36),
        big * 0.55,
        0.168,
        turn + 0.19,
        wetShade ? 0x383a59 : ash,
        wetShade ? 0x437d89 : amber,
      );
    }
    if (h > 0.92 && (dz < 0 || dx !== 0) && random() < 0.55) {
      // Tall thin fractures run to different depths in the wall.
      const elev = min(h * 0.83, range(0.84, 2.11));
      for (let j = 0; j < (bulky ? 3 : 2); j++) {
        const side = j * 0.219 - 0.18;
        const width = range(0.14, 0.233);
        basalt(
          u + dz * side + 0.089 * dx,
          y,
          v - dx * side + 0.089 * dz,
          width,
          elev * range(0.6, 1),
          0.229,
          turn,
          ash,
          pick([red, crown, 0xce6837]),
        );
      }
    }
    const lush = sin(u * 2.17 + v * 0.94) + cos(v * 1.41 - u * 0.63);
    if (lush > 0.21 && !falls(tile(x, z)) && tile(x, z) !== 0x202) {
      const a = u - 0.141 * dx,
        b = v - 0.141 * dz;
      rock(a, y, b, 0.284, water ? 0.25 : 0.151, 0.182, 0x204854, 0x497c40, turn, 7);
      tuft(a, y + 0.067, b, min(0.315, h * 0.79) * range(0.73, 1.04), lush > 1.28);
      if (lush > 1) tuft(a + 0.23 * dz, y + 0.031, b - 0.23 * dx, 0.202, false);
    }
  }
  // Deliberate groups of crystals lead the eye from the exit to the span
  // and the two falls. Keep the reservoirs and event staging area open.
  for (const [x, z, y, r, c] of [
    [28.48, 16.72, 0.13, 0.9, aquamarine],
    [24.08, 16.46, 0.19, 0.67, citrine],
    [22.47, 17.21, 0.24, 1.14, aquamarine],
    [24.06, 12.52, 0.21, 0.85, violet],
    [26.51, 8.52, 0.15, 0.52, citrine],
    [28.49, 4.48, 0.23, 0.78, aquamarine],
    [18.41, 12.51, 0.53, 0.97, violet],
    [16.62, 14.5, 0.37, 1.19, citrine],
    [7.28, 13.61, 0.34, 1.16, aquamarine],
    [5.54, 14.82, 0.17, 0.68, citrine],
    [17.73, 6.16, 0.19, 1.05, violet],
    [11.71, 3.5, 0.27, 0.88, aquamarine],
    [8.17, 3.57, 0.25, 0.59, citrine],
    [0.49, 5.18, 0.21, 0.96, violet],
    [3.6, 12.58, 0.18, 0.9, citrine],
    [1.49, 19.46, 0.09, 0.73, aquamarine],
    [5.33, 18.42, 0.17, 0.71, violet],
    [15.53, 20.47, 0.11, 0.73, citrine],
    [9.51, 23.43, 0.12, 0.42, aquamarine],
    [8.32, 25.36, 0.19, 0.88, citrine],
    [3.48, 24.71, 0.24, 0.85, aquamarine],
    [14.57, 27.02, 0.24, 0.75, violet],
    [19.45, 28.83, 0.37, 0.88, citrine],
    [22.62, 27.39, 0.21, 1.04, aquamarine],
    [24.54, 31.07, 0.19, 0.74, citrine],
    [28.5, 33.17, 0.24, 0.85, violet],
    [1.44, 30.17, 0.19, 0.63, violet],
    [2.66, 34.65, 0.09, 1.03, aquamarine],
    [17.47, 33.9, 0.12, 0.83, aquamarine],
    [11.72, 37.55, 0.12, 0.46, citrine],
    [2.5, 39, 0.16, 0.91, citrine],
    [9.23, 40, 0.08, 0.42, aquamarine],
  ])
    vein(x, y, z, r, c);

  // Ground cover in drifts. Keep a quiet worn centre between gravel
  // banks, with intermittent flecks of bright native gold in the dust.
  for (let i = 0; i < 6300; i++) {
    const x = range(0.5, width - 1.5),
      z = range(2.5, height - 1.5),
      u = round(x),
      v = round(z);
    const id = tile(u, v);
    if (solid(u, v) || wet(u, v) || bridge(id) || id === 0x202 || nearDoor(x, z)) continue;
    const edge = distance(x, z, wall, 1);
    const seam = sin(x * 3 + z * 1.3) + 0.64 * cos(z * 5.7 - x * 0.62);
    if (random() > 0.16 + 0.61 * bell(edge * 2.7) + 0.21 * seam) continue;
    const tiny = random() < 0.62;
    const r = tiny ? range(0.022, 0.076) : range(0.08, 0.18);
    if (distance(x, z, wet, 1) < r) continue;
    at(x, z);
    const a = range(-0.57, 0.57);
    const c = pick([0xc87740, 0xe7a152, 0xffdc83, 0xfaba67, 0xbf7048, 0xffcb7b]);
    rock(x, -0.008, z, r, r * 0.19 + 0.009, r * range(0.29, 0.74), 0x9e5037, c, a, 6);
    if (random() > 0.37)
      rock(x + r * 1.21, 0.001, z + r * 0.82, r * 0.38, r * 0.092 + 0.008, r * 0.26, red, c, a, 5);
  }
  for (let i = 0; i < 520; i++) {
    const [u, v, r] = pick(skylights);
    const h = range(0.16, 1.86);
    const x = u + range(-0.96, 0.96) * r + 0.56 * h,
      z = v + range(-0.69, 0.69) * r - 0.3 * h;
    if (!open(round(x), round(z)) || min(abs(x - round(x)), abs(z - round(z))) < 0.065) continue;
    at(x, z);
    if (i % 16 === 0) spark(x, h, z, 0.044, butter);
    else drop(x, h, z, range(0.006, 0.018), gold);
  }

  // Small fields of quartz above the high water mark. Centre the brightest
  // sparks on the same blue blooms that are painted into the vaulted rock.
  for (const [x, z] of clusters) {
    const q = knot(round((x + 0.5) * cuts), round((z + 0.5) * cuts));
    if (!(q.h > 0.4) || q.night < 0.48) continue;
    at(q.x, q.z);
    const size = range(0.12, 0.21);
    spark(q.x, q.h + 0.089, q.z, size, milk, 0.46);
    for (let i = 0; i < 14; i++) {
      const a = angle(),
        r = range(0.22, 0.98);
      const u = x + cos(a) * r,
        v = z + sin(a) * r * 0.46 - 0.25 * cos(a) * r;
      const t = knot(round((u + 0.5) * cuts), round((v + 0.5) * cuts));
      if (t.h > 0.43 && t.night > 0.53) starlight(t.x, t.h + 0.067, t.z, 0.023 + 0.068 * random() ** 4);
    }
  }

  // Scales of fractured cap rock break the flat tops of the narrow fins.
  // Stay well inside the rim, particularly above the cutscene and the stairs.
  for (const [x, z, dx, dz] of margins) {
    if (nearDoor(x, z) || random() > 0.64) continue;
    const u = x + 0.79 * dx + range(-0.21, 0.21) * dz,
      v = z + 0.79 * dz + range(-0.21, 0.21) * dx;
    if (open(round(u), round(v))) continue;
    const q = knot(round((u + 0.5) * cuts), round((v + 0.5) * cuts));
    if (!q.h || q.night > 0.7 || warps.some((w) => abs(w.x - u) < 1.26 && abs(w.z - v) < 0.9)) continue;
    at(u, v);
    const h = min(q.h, limit(u, v)),
      theta = Math.atan2(-dx, dz);
    const tint = mix(0xe69243, 0x6d3948, smooth(h, 0.28, 1.46));
    for (let i = -1; i <= 1; i++) {
      const w = range(0.15, 0.31);
      const px = u + dz * i * 0.235,
        pz = v - dx * i * 0.235;
      const host = knot(round((px + 0.5) * cuts), round((pz + 0.5) * cuts));
      const foot = min(h, host.h ?? h);
      basalt(
        px,
        foot * 0.74 - 0.04,
        pz,
        w,
        range(0.09, 0.204) + foot * 0.26,
        w * range(0.55, 0.94),
        theta + range(-0.36, 0.36),
        mix(red, wine, 0.5),
        tint,
      );
    }
  }

  // Mineral lace on the wet shelves, reflected in broken cyan strokes.
  // Hummocks on the long central banks frame the bridge and story scene.
  for (let z = 1; z < height - 1; z++)
    for (let x = 1; x < width - 1; x++) {
      if (!wet(x, z) || solid(x, z) || falls(tile(x, z)) || bridge(tile(x, z))) continue;
      at(x, z);
      for (const [dx, dz] of sides) {
        const i = x + dx,
          j = z + dz;
        if (wet(i, j) || !open(i, j) || bridge(tile(i, j))) continue;
        const u = x + 0.475 * dx,
          v = z + 0.475 * dz,
          theta = Math.atan2(-dx, dz);
        const nodes = [];
        for (let n = -4; n <= 4; n++) {
          const d = 0.121 + 0.053 * sin(x * 2 + z + n * 0.93);
          nodes.push([u - d * dx + dz * n * 0.117, -0.052, v - d * dz - dx * n * 0.117, range(0.008, 0.022)]);
        }
        ribbon(nodes, 0x8cebdc);
        for (let n = 0; n < 4; n++) {
          const a = range(-0.38, 0.38),
            r = range(0.057, 0.155);
          rock(
            u + dz * a,
            -0.061,
            v - dx * a,
            r * 1.24,
            range(0.061, 0.138),
            r * 0.78,
            0x456367,
            pick([0xb6bc72, 0xf4b650, 0xa26e50]),
            theta,
            6,
          );
        }
        if (random() < 0.57 && !nearDoor(i, j)) {
          rock(u + 0.034 * dx, -0.044, v + 0.034 * dz, 0.284, 0.104, 0.172, fern, 0x7a9e48, theta, 7);
          const shift = (random() < 0.5 ? 1 : -1) * 0.297;
          tuft(
            u + 0.034 * dx + shift * dz,
            0.006,
            v + 0.034 * dz - shift * dx,
            range(0.137, 0.202),
            random() < 0.43,
          );
        }
      }
      if (random() < 0.39 && distance(x, z, land, 1) > 0.43) {
        const start = angle(),
          u = x + 0.47 * sin(start),
          v = z + 0.31 * cos(2 * start);
        for (let n = 0; n < 3; n++)
          ripple(
            u,
            -0.071,
            v,
            0.31 + 0.071 * n,
            0.135 + 0.046 * n,
            start + n * 0.39,
            range(0.91, 2.07),
            range(0.008, 0.016),
            n === 1 ? 0x65ddda : 0x3cb8c3,
          );
      }
    }

  // Flat splinters in loose drifts, lit on one broken edge. Their long axes
  // turn together along an exposed bedding plane rather than along tile rows.
  for (let i = 0; i < 1400; i++) {
    const x = range(0.5, width - 1.5),
      z = range(2.5, height - 1.5),
      u = round(x),
      v = round(z);
    if (solid(u, v) || wet(u, v) || bridge(tile(u, v)) || nearDoor(x, z) || tile(u, v) === 0x202) continue;
    const near = distance(x, z, wall, 1);
    if (near < 0.16 || distance(x, z, wet, 1) < 0.18 || random() < 0.36 * near) continue;
    at(x, z);
    const axis = 0.6 * sin(x * 1.82 + z) + 0.36 * cos(2.73 * z - x);
    const row = pick([0xf4ab53, 0xffd981, 0xca663d, 0xfeae66]);
    for (let k = 0; k < 5; k++) {
      const a = range(-0.21, 0.21),
        b = range(-0.139, 0.139);
      const w = range(0.032, 0.136) * (k === 0 ? 1.61 : 0.7);
      rock(
        x + a,
        -0.007,
        z + b,
        w,
        range(0.013, 0.031),
        w * range(0.34, 0.72),
        0x9c5640,
        row,
        axis + range(-0.31, 0.31),
        5,
      );
    }
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { xyz, rgb, idx, kind, sky } of patches.values()) {
    if (!idx.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // Blend high crests into the sky. A grazing rim highlight on the back
    // of a cut cliff would otherwise trace a bright seam across the stars.
    if (sky) {
      const n = g.attributes.normal,
        up = new T.Vector3(0, 1, 0),
        dir = new T.Vector3();
      for (const [i, t] of sky) {
        dir.fromBufferAttribute(n, i).lerp(up, t).normalize();
        n.setXYZ(i, dir.x, dir.y, dir.z);
      }
    }
    const mesh = new T.Mesh(g, material);
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = kind === 0;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
