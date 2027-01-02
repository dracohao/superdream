import { aside } from "../ledgeLand.mjs";
// Jagged Pass, from the ash line on Mt. Chimney to the forest on Route 112.
export const name = "Jagged Pass";
// Eric, Ethan, Diana, the Magma guard, Autumn and Julio. The field owns
// the Burn Heal (3). Both background events are hidden finds, not signs.
export const actors = { 1: 2, 2: 3, 4: 1, 5: 2, 6: 1, 7: 3 };

export default function jaggedPass({ T, root, map, random, tree, path, flower }) {
  const { PI, sin, cos, abs, min, max, floor, round, hypot, exp } = Math;
  const tau = PI * 2,
    smooth = T.MathUtils.smoothstep;
  const range = (a, b) => a + random() * (b - a);
  const pick = (a) => a[floor(random() * a.length)];
  const wiggle = (n) => range(-n, n);
  const tile = (x, z) => map.tile(round(x), round(z));
  const grass = (t) => t === 0x206 || t === 0x207;
  const hop = (t) => t === 0x2fe || (t >= 0x300 && t <= 0x303);
  const lip = (t) => t >= 0x2e8 && t <= 0x2fd;
  const paint = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!paint.has(c)) paint.set(c, new T.Color(c));
    return paint.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), t);
  const plum = 0x533749,
    aubergine = 0x352a40,
    clay = 0xac5841;
  const copper = 0xc97048,
    ochre = 0xe59558,
    wheat = 0xf9ca80;
  const pine = 0x185353,
    moss = 0x609435,
    citrus = 0xc8d94e;

  // Match region.mjs's spatial bins. Only the continuous ground and its
  // inlays use the foot-contact shader. The outcrops cast real shadows.
  const bins = new Map();
  let batch;
  function at(x, z, kind = 0) {
    const key = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5) + 4096 * kind;
    if (!bins.has(key)) bins.set(key, { kind, p: [], c: [], index: [] });
    batch = bins.get(key);
  }
  function point(x, y, z, tint, light = 1) {
    const c = color(tint);
    batch.c.push(c.r * light, c.g * light, c.b * light);
    return batch.p.push(x, y, z) / 3 - 1;
  }
  const count = () => batch.p.length / 3;
  const tri = (a, b, c) => batch.index.push(a, b, c);
  const quad = (a, b, c, d) => batch.index.push(a, b, c, a, c, d);
  function band(a, b, n) {
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      quad(a + j, b + j, b + k, a + k);
    }
  }
  function cap(a, center, n) {
    for (let j = 0; j < n; j++) tri(center, a + ((j + 1) % n), a + j);
  }

  // A small half-buried stone, tuft of moss or leaf pad. The bevel is
  // biased uphill so even the tiniest pebbles have a cool contact edge.
  function pebble(x, y, z, rx, h, rz, c, n = 7) {
    const a = range(0, tau),
      first = count();
    for (let j = 0; j < n; j++) {
      const t = a + (tau * j) / n,
        k = range(0.85, 1.12);
      point(x + rx * k * cos(t), y, z + rz * k * sin(t), c, 0.4);
    }
    for (let j = 0; j < n; j++) {
      const t = a + (tau * j) / n,
        k = range(0.54, 0.84);
      point(
        x + rx * k * cos(t),
        y + h * range(0.55, 0.84),
        z + rz * (k * sin(t) - 0.06),
        c,
        0.92 + 0.13 * cos(t),
      );
    }
    band(first, first + n, n);
    cap(first + n, point(x + rx * 0.1, y + h, z - rz * 0.12, c, 1.12), n);
  }
  function stem(x, y, z, u, v, w, r, s, c, n = 6) {
    const d = new T.Vector3(u - x, v - y, w - z).normalize();
    const b = new T.Vector3(0, 0, 1);
    if (abs(d.z) > 0.95) b.set(1, 0, 0);
    const f = d.clone().cross(b).normalize();
    b.crossVectors(f, d);
    const first = count();
    for (const [px, py, pz, radius, light] of [
      [x, y, z, r, 0.67],
      [u, v, w, s, 1],
    ]) {
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          k = radius * cos(a),
          l = radius * sin(a);
        point(px + f.x * k + b.x * l, py + f.y * k + b.y * l, pz + f.z * k + b.z * l, c, light);
      }
    }
    band(first, first + n, n);
    cap(first + n, point(u, v, w, c, 1.24), n);
  }

  // The regional meadow knows only the general tileset's grass. Keep
  // it below the ash bed, then grow Lavaridge's two grasses explicitly.
  path(
    [
      [-18, 16],
      [48, 16],
    ],
    34,
  );
  const trails = [];
  function track(r, ...points) {
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        u = points[i][0] - x,
        v = points[i][1] - z;
      trails.push({ x, z, u, v, r, inv: 1 / (u * u + v * v) });
    }
  }
  // Worn landings, lateral shortcuts and the much narrower Acro lines.
  track(
    0.78,
    [13.5, -12],
    [13.5, 7.4],
    [13.2, 9],
    [13.9, 11],
    [13.45, 13],
    [13.7, 15.3],
    [13.23, 17],
    [13.6, 19.7],
  );
  track(0.45, [10, 8], [13.35, 8.1], [17.5, 7.78], [18, 8.15], [18, 10.35], [21, 10.42], [21.25, 14.2]);
  track(0.48, [8.9, 11.4], [11.5, 10.3], [13.9, 10.1], [17.85, 10.55], [18.6, 12], [18.4, 14.8]);
  track(0.42, [10, 12], [13.1, 12.5], [16.4, 12.1], [18.2, 11.7]);
  track(0.48, [10.3, 15], [12.5, 15.5], [14, 15], [17.1, 15.15]);
  track(
    0.65,
    [8.1, 19.1],
    [10.7, 20.3],
    [14.5, 20.8],
    [17.9, 20.25],
    [21.7, 20],
    [21.43, 23.6],
    [20.7, 25.8],
    [21, 27],
    [21, 30.7],
  );
  track(0.5, [22, 16], [22, 19.8]);
  track(0.46, [16, 17.8], [16, 19.55], [14.6, 21.36]);
  track(0.36, [20.9, 24.4], [23, 24]);
  track(0.47, [11.9, 19.8], [9.34, 21.1], [9, 22.7]);
  track(
    0.74,
    [13.95, 20.2],
    [13.15, 22],
    [14.9, 23.35],
    [16.5, 25.22],
    [15.6, 27.42],
    [13.45, 29],
    [12.25, 31.7],
    [13.35, 34.43],
    [14.55, 36.6],
    [14.48, 39.4],
    [14.5, 49],
  );
  track(0.47, [14.05, 25.13], [16.52, 24.8], [18.27, 25.22], [21.03, 25.04]);
  track(0.52, [8.3, 27.24], [11, 27.16], [12.25, 28.95], [17.16, 29.12], [20.72, 28.74]);
  track(
    0.46,
    [7.05, 29.5],
    [8.95, 29.25],
    [9, 33.14],
    [11.5, 34.56],
    [14.4, 34.7],
    [16.73, 35.1],
    [19.84, 34],
    [21.2, 31.63],
  );
  track(0.35, [9.08, 31.37], [12.75, 30.89], [14.84, 31.4]);
  function wear(x, z) {
    let d = 4;
    for (const a of trails) {
      const dx = x - a.x,
        dz = z - a.z;
      const t = max(0, min(1, (dx * a.u + dz * a.v) * a.inv));
      d = min(d, hypot(dx - t * a.u, dz - t * a.v) - a.r);
    }
    return d + 0.093 * sin(x * 4.1 + z * 2.46) + 0.044 * cos(z * 11 - x * 3) + 0.06 * sin(x * 9.7 + z * 7.7);
  }
  // Soft, non-repeating contact stains at the foot of ledges, trees
  // and grass clumps. Preserve the tunnel through the two exit pairs.
  function stain(x, z) {
    let rim = 1,
      green = 0;
    for (let v = round(z) - 1; v <= round(z) + 1; v++)
      for (let u = round(x) - 1; u <= round(x) + 1; u++) {
        const t = map.tile(u, v);
        const d = hypot(x - u, z - v);
        if (map.solid(u, v) && t !== 0x271 && t !== 1) rim = min(rim, 0.43 + 0.57 * smooth(d, 0.33, 1.24));
        if (grass(t)) green = max(green, 1 - smooth(d, 0.41, 0.83));
      }
    return [rim, green];
  }
  function surface(x, z) {
    const swirl = sin(0.79 * x + 1.45 * z + 0.63 * cos(2.5 * x - z)) * cos(1.07 * x - 0.61 * z);
    const dust = 0.5 + 0.29 * swirl + 0.12 * cos(4.7 * x + 6.3 * z) + 0.078 * sin(11 * x - 3 * z);
    const ash = 1 - smooth(z + 1.06 * swirl, 10, 21);
    const d = wear(x, z),
      verge = smooth(d, -0.23, 0.21);
    const turf = smooth(z + 0.35 * swirl, 36.1, 38.3);
    const [rim, green] = stain(x, z);
    const base = mix(0xac6655, 0xe59063, dust).lerp(mix(0x957f90, 0xe7c1a5, dust), ash);
    base.lerp(mix(0x6ca645, 0xb9d953, dust), turf);
    const lane = mix(0xde9b68, 0xf5c585, dust).lerp(mix(0xd3a08b, 0xf3d4ad, dust), ash);
    base.lerp(lane, 1 - verge);
    base.lerp(mix(0x4b8037, 0x648073, ash), green * 0.89);
    // Cool the stone as the sunlight gives way to the fissure.
    const cave = 1 - smooth(hypot(x - 16, (z - 17.53) * 0.78), 0.59, 1.25);
    base.lerp(color(aubergine), cave * 0.96);
    return base.multiplyScalar(rim * (0.99 + wiggle(0.05) - 0.14 * exp(-28 * d * d)));
  }
  // One connected wash across each chunk. Lattice samples are displaced
  // coherently in world space, including where adjacent chunks meet.
  for (let iz = -15; iz < 50; iz += 5)
    for (let ix = -10; ix < 40; ix += 5) {
      at(ix + 2, iz + 2, 1);
      const n = ix >= 5 && ix <= 20 && iz >= 0 && iz <= 40 ? 30 : 10;
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const x = ix - 0.5 + (5 * i) / n,
            z = iz - 0.5 + (5 * j) / n;
          const u = x + (i && i < n ? 0.041 * sin(x * 84 + z * 149) : 0);
          const v = z + (j && j < n ? 0.041 * cos(x * 191 - z * 56) : 0);
          const k = point(u, 0.012, v, surface(u, v));
          if (i && j) quad(k - n - 2, k - 1, k, k - n - 1);
        }
    }

  // Cinder sprays and flecks bank up at the edges of the footpaths.
  function fleck(x, y, z, r, angle, tint) {
    const dx = cos(angle) * r,
      dz = sin(angle) * r;
    const p = point(x - dx, y, z - dz, tint, 0.79);
    point(x - dz * 0.54, y + 0.008, z + dx * 0.54, tint, 0.88);
    point(x + dx, y, z + dz, tint);
    point(x + dz * 0.68, y + 0.003, z - dx * 0.68, tint, 1.23);
    quad(p, p + 1, p + 2, p + 3);
  }
  for (let i = 0; i < 2850; i++) {
    const x = range(5, 25),
      z = range(3, 41),
      t = tile(x, z);
    if (map.solid(round(x), round(z)) || grass(t) || hop(t) || t === 0x2af) continue;
    const inside = abs(x - 16) < 0.86 && abs(z - 17.4) < 1.03;
    const d = wear(x, z);
    if (d < -0.24 && random() < 0.77) continue;
    at(x, z, 1);
    const tint =
      z < 14
        ? pick([0xeccdb3, 0xb79695, 0xffe3bd, 0xac8d86])
        : pick([0xce805e, 0xf3b46b, 0x9e5647, 0xeb9a59, 0xffd997]);
    const flake = inside ? plum : tint;
    for (let j = 0; j < 4; j++) {
      const u = x + wiggle(0.21),
        v = z + wiggle(0.14);
      const r = (0.018 + 0.117 * random() ** 2) * (d < -0.13 ? 0.61 : 1);
      if (j === 0 && r > 0.069) pebble(u, 0.008, v, r, r * 0.33, r * 0.72, flake, 6);
      else fleck(u, 0.016, v, r, wiggle(0.8), flake);
    }
  }

  // Uplifted red tuff. Each buttress has its own fracture planes, with a
  // thin stripe of iron-rich stone under the bleached, slanted upper bed.
  const shelves = [];
  function crag(x, z, rx, rz, h, basalt = 0) {
    at(x, z);
    const n = 9,
      a = range(0, tau);
    const lean = wiggle(0.27),
      rake = wiggle(0.18);
    const ash = 1 - smooth(z, 9, 19);
    const face = mix(pick([0xa15040, 0xa2584d, 0x95524d, 0xb0543a]), 0x584152, basalt);
    const seam = mix(0xd9784b, 0xb54435, basalt);
    const crown = mix(mix(0xe48e5c, 0xe7b8a0, ash), 0x965257, basalt);
    const shape = [];
    for (let j = 0; j < n; j++) {
      const t = a + (tau * (j + wiggle(0.24))) / n;
      const u = cos(t),
        v = sin(t);
      const k = range(0.91, 1.08) / (u ** 4 + v ** 4) ** 0.25;
      shape.push([u * k, v * k, range(0.79, 1.14), wiggle(0.068) + lean * u * 0.38 + rake * v * 0.4]);
    }
    const lip = range(0.58, 0.74);
    // A buried flow breaks through at the stair cut, the arch and the
    // spur dividing the lower switchbacks. Leave the soil cap in place.
    const glass = max(
      1 - smooth(hypot(x - 16, (z - 18) * 1.8), 1.5, 5.1),
      0.84 * (1 - smooth(hypot(x - 12, z - 25), 1, 3.4)),
      0.68 * (1 - smooth(hypot(x - 14, (z - 13) * 2), 1.2, 4)),
    );
    const rind = mix(face, 0x40384f, glass);
    const roll = mix(seam, 0x976276, glass);
    const oxide = mix(seam, 0xffad67, glass);
    const folded = glass > 0.23 && h > 0.45;
    const layers = folded
      ? [
          [1.06, -0.045, aubergine, 0.7],
          [0.96, 0.2, rind, 0.79],
          [0.92, lip - 0.21, rind, 0.99],
          [0.86, lip - 0.16, aubergine, 0.86],
          [0.91, lip - 0.12, roll, 1.16],
          [0.87, lip - 0.078, rind, 0.87],
          [0.82, lip - 0.04, aubergine, 0.8],
          [0.92, lip, oxide, 1.06],
          [0.94, lip + 0.04, roll, 1],
          [0.85, 0.84, rind, 1.1],
          [0.77, 0.91, roll, 1.06],
          [0.68, 0.95, crown, 0.89],
          [0.43, 1, crown, 1.03],
        ]
      : [
          [1.06, -0.045, aubergine, 0.7],
          [0.96, 0.2, face, 0.72],
          [0.83, lip - 0.11, face, 1],
          [0.86, lip - 0.068, plum, 0.92],
          [0.92, lip - 0.028, seam, 0.95],
          [0.94, lip, face, 0.85],
          [0.8, 0.86, face, 1.14],
          [0.68, 0.95, crown, 0.89],
          [0.43, 1, crown, 1.03],
        ];
    let last;
    for (const [r, y, tint, light] of layers) {
      const first = count();
      for (const [u, v, f, q] of shape) {
        const wave = sin(3.1 * (x + rx * u) + 1.7 * (z + rz * v)) - 0.65 * v;
        const belt = smooth(glass, 0, 0.4) * smooth(y, 0.2, lip - 0.12) * (1 - smooth(y, lip, 0.95));
        const cut = 0.5 + 0.5 * cos(4 * u - 2 * v + x + z);
        const scour = glass * smooth(y, 0.68, 0.91) * (1 - smooth(y, 0.91, 1)) * max(0, v - 0.34 * u);
        const s = r + 0.077 * sin(4 * u + 5 * v + 6 * y) - 0.11 * cut * belt - 0.085 * scour;
        const rise = y + q * min(1, 2 * y) + 0.071 * wave * belt - 0.048 * scour;
        point(
          x + rx * (u * s + y * lean),
          y < 0 ? y : h * rise,
          z + rz * (v * s + y * rake),
          tint,
          f * light * (1 - 0.38 * cut * belt),
        );
      }
      if (last !== undefined) band(last, first, n);
      last = first;
    }
    cap(last, point(x + rx * lean, 1.026 * h, z + rz * rake, crown), n);
    if (rx > 0.29 && rz > 0.26 && h > 0.4 && x > 4 && x < 26 && z > 4 && z < 38)
      shelves.push([x + rx * lean, h, z + rz * rake, min(rx, rz)]);
  }
  // Join neighbouring rock-wall metatiles into long outcrops. Break them
  // at the stair cuts and reserve the core of the arch for the hideout.
  function wall(x, z) {
    if (x < 0 || x >= map.width || z < 0 || z >= map.height || !map.solid(x, z)) return false;
    const t = tile(x, z);
    if (x >= 15 && x <= 17 && z >= 16 && z <= 18) return false;
    return (t >= 0x263 && t <= 0x27c && t !== 0x271) || t === 0x317 || t === 0x30d;
  }
  function cliffHeight(x, z) {
    // Cut down foreground crowns along the sightline to a playable tile.
    if (!map.solid(x, z - 1)) return range(0.49, 0.72);
    if (!map.solid(x, z - 2)) return range(0.83, 1.33);
    return range(1.2, 2.33) + 0.46 * cos(0.73 * x + 0.28 * z);
  }
  function ridge(x, z, len, vertical) {
    const pieces = max(1, round(len / range(0.84, 1.55)));
    let left = -0.5;
    for (let j = 0; j < pieces; j++) {
      const right = -0.5 + (len * (j + 1)) / pieces + (j + 1 < pieces ? wiggle(0.16) : 0);
      const center = (left + right) * 0.5,
        r = (right - left) * 0.57;
      const u = x + (vertical ? wiggle(0.047) : center),
        v = z + (vertical ? center : wiggle(0.04));
      const width = vertical ? 0.51 : r,
        depth = vertical ? r : 0.51;
      const h = cliffHeight(round(u), round(v));
      crag(u, v, width, depth, h);
      const side = random() < 0.5 ? -1 : 1;
      crag(u + width * 0.6 * side, v + depth * 0.53, width * 0.46, depth * 0.54, h * range(0.35, 0.81));
      if (h > 1.48)
        crag(u - width * 0.52 * side, v + depth * 0.55, width * 0.42, depth * 0.57, h * range(0.35, 0.57));
      left = right;
    }
  }
  const rock = new Set();
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const available = (u, v) => wall(u, v) && !rock.has(u + v * map.width);
      if (!available(x, z)) continue;
      let w = 1,
        d = 1;
      while (available(x + w, z)) w++;
      while (available(x, z + d)) d++;
      const vertical = w < d,
        len = max(w, d);
      ridge(x, z, len, vertical);
      for (let j = 0; j < len; j++) rock.add(x + z * map.width + j * (vertical ? map.width : 1));
    }
  // A folded ridgeline beyond the summit warp, and the deep ravines
  // visible between the trees at the two extremities of the switchback.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const r = range(1, 2.15);
      crag(13.5 + side * (2.8 + i * 1.6), range(-5, -1.6), r, r * 1.25, range(2.7, 6.2), 0.39);
    }
    for (let i = 0; i < 21; i++) {
      const z = i * 1.95 - 5;
      crag((side === 1 ? 31 : -2) + wiggle(0.4), z, range(1.6, 2.8), 1.7, range(2.6, 5.1), 0.33);
    }
  }
  for (let i = 0; i < 8; i++) crag(3 + i * 3, -10 + wiggle(1.3), 3.1, 3.6, range(4, 7.1), 0.62);

  // One-way shelves. The light, worn back of the slab rolls over a
  // chipped edge into a dark, undercut face in the direction of the jump.
  // The field pose rises .73 on the crossing, so the rim stays below .4.
  function ledge(x, z, len, dx, dz) {
    const ash = 1 - smooth(z, 10, 18);
    const top = mix(0xd28a5e, 0xdba892, ash);
    const high = mix(0xffcf84, 0xffdeb4, ash);
    const profile = [
      [-0.48, 0.009, clay],
      [-0.33, 0.159, top],
      [-0.04, 0.29, top],
      [0.086, 0.32, high],
      [0.17, 0.288, ochre],
      [0.215, 0.239, copper],
      [0.18, 0.086, 0x733745],
      [0.29, 0.046, plum],
      [0.45, 0.009, clay],
    ];
    const n = profile.length;
    const segments = max(2, round(len * 2.35));
    // +u follows the run, +v is the landing side.
    const X = (u, v) => x + dz * u + dx * v;
    const Z = (u, v) => z - dx * u + dz * v;
    let left = -0.495,
      rise = 0.93,
      offset = 0;
    for (let j = 0; j < segments; j++) {
      const right = ((j + 1) * len) / segments - 0.5 + (j + 1 < segments ? wiggle(0.098) : -0.005);
      const endRise = range(0.84, 1.1),
        endOffset = wiggle(0.078);
      const u = (left + right) * 0.5;
      at(X(u, 0), Z(u, 0));
      const first = count(),
        light = range(0.86, 1.09);
      const mid = range(0.92, 1.17),
        bow = wiggle(0.081);
      for (const [t, k, s] of [
        [left, rise, offset],
        [u, mid, bow],
        [right, endRise, endOffset],
      ]) {
        for (const [v, h, tint] of profile) {
          const p = v + s * min(1, h * 11);
          point(X(t, p), h * k, Z(t, p), tint, t === u ? light * 1.09 : light * 0.87);
        }
      }
      for (let k = 0; k < 2; k++)
        for (let v = 1; v < n; v++) {
          const p = first + k * n + v;
          quad(p - 1, p, p + n, p + n - 1);
        }
      // Hairline fractures on the back slope open into chipped notches
      // at the edge. Follow the same profile, including the two bends.
      if (j && cos(left * 22 + x + 4 * z) > 0.01) {
        const fracture = count();
        for (let i = 1; i <= 5; i++) {
          const [v, h] = profile[i],
            t = left + 0.032 * sin(i * 3 + u);
          const edge = v + offset + 0.012 * max(0, i - 3);
          const width = 0.004 + 0.009 * i;
          point(X(t, edge), h * rise + 0.01, Z(t, edge), clay, 0.66);
          point(X(t + width, edge), h * rise + 0.016, Z(t + width, edge), i < 3 ? copper : top);
          if (i > 1) {
            const k = fracture + 2 * (i - 1);
            quad(k - 2, k, k + 1, k - 1);
          }
        }
      }
      // Closed end-grain on the two exposed ends.
      for (const side of [0, 1])
        if (j === (side ? segments - 1 : 0)) {
          const a = first + 2 * n * side,
            t = side ? right : left;
          const k = point(X(t, 0), 0.025, Z(t, 0), clay);
          for (let i = 1; i < n; i++) tri(k, a + i - side, a + i - 1 + side);
        }
      // Broken facets project just below the bright leading line.
      const r = (right - left) * 0.46,
        v = 0.19 + bow;
      pebble(
        X(u, v),
        0.026,
        Z(u, v),
        dz ? r : 0.124,
        range(0.1, 0.219),
        dz ? 0.121 : r,
        pick([0xa14c39, 0xbe613d, 0x863f3b]),
        6,
      );
      if (random() < 0.7) {
        const f = 0.366 + wiggle(0.049);
        pebble(X(u, f), 0.01, Z(u, f), range(0.045, 0.128), 0.056, 0.074, pick([plum, clay, copper]), 5);
      }
      left = right;
      rise = endRise;
      offset = endOffset;
    }
  }
  const south = (t) => [0x2ea, 0x2fc, 0x2fd, 0x2f0, 0x2f1].includes(t);
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const t = tile(x, z);
      if (!lip(t)) continue;
      if (south(t) && !south(tile(x - 1, z))) {
        let len = 1;
        while (south(tile(x + len, z))) len++;
        aside([bins], () => ledge(x, z, len, 0, 1));
      }
      if ((t === 0x2e8 || t === 0x2e9) && tile(x, z - 1) !== t) {
        let len = 1;
        while (tile(x, z + len) === t) len++;
        const east = t === 0x2e9;
        aside([bins], () => ledge(x, z + (east ? len - 1 : 0), len, east ? 1 : -1, 0));
      }
      if (!south(t) && t !== 0x2e8 && t !== 0x2e9) crag(x, z, 0.53, 0.51, range(0.48, 0.61));
    }

  // The five Acro climbs have individual round volcanic plugs. Paired
  // scuffs, dark sockets and chalk-polished tops set them apart from the
  // thin, continuous jump shelves. Keep their centres low under the bike.
  function plug(x, z) {
    at(x, z, 1);
    const n = 13,
      phase = range(0, tau);
    const crown = mix(0xe7a36a, 0xe6b69c, 1 - smooth(z, 11, 19));
    let prev;
    for (const [r, h, c] of [
      [0.5, 0.013, 0xb67354],
      [0.379, 0.019, 0x713d39],
      [0.347, 0.026, plum],
      [0.33, 0.068, clay],
      [0.294, 0.087, wheat],
      [0.25, 0.094, crown],
    ]) {
      const a = count();
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n;
        const k = r * (1 + 0.068 * sin(t * 3 + phase) + 0.042 * cos(t * 5));
        point(x + k * cos(t), h, z + k * sin(t) - h * 0.43, c, 0.94 + 0.21 * cos(t + 0.84));
      }
      if (prev !== undefined) band(prev, a, n);
      prev = a;
    }
    cap(prev, point(x, 0.104, z - 0.056, 0xffd497), n);
    for (const dx of [-0.22, 0.22]) {
      for (let i = 0; i < 3; i++) {
        fleck(x + dx + wiggle(0.018), 0.022, z + 0.37 + 0.087 * i, 0.049, dx * 2, i === 2 ? wheat : 0x995440);
      }
    }
    // The two worn Vs of a knobby tire point up the climb. Inlay the
    // crest, rather than adding height to a live wheel's contact point.
    for (const v of [-0.12, 0.022])
      for (const s of [-1, 1]) {
        const a = point(x, 0.108, z + v - 0.057, 0x854634);
        point(x + s * 0.149, 0.103, z + v + 0.036, 0xd67d41);
        point(x + s * 0.136, 0.104, z + v + 0.075, wheat);
        point(x, 0.109, z + v + 0.007, 0x9c573e);
        if (s > 0) quad(a, a + 3, a + 2, a + 1);
        else quad(a, a + 1, a + 2, a + 3);
      }
  }
  // Sleeper stairs. Shallow kiln-baked treads sit in a blued iron
  // frame with worn brass edges and two lines of hand-driven pins.
  function tread(x, z, w, d, h, c) {
    const a = count(),
      bevel = min(d * 0.28, 0.047);
    const corners = [
      [1, -1],
      [1, 1],
      [-1, 1],
      [-1, -1],
    ];
    for (const [inset, y, tint] of [
      [0, 0.006, 0x453846],
      [0, h - 0.021, 0x80422f],
      [0.017, h, c],
    ]) {
      for (const [sx, sz] of corners) {
        const u = w / 2 - inset,
          v = d / 2 - inset;
        point(
          x + sx * (u - (sx === sz ? 0 : bevel)),
          y,
          z + sz * (v - (sx === sz ? bevel : 0)),
          tint,
          0.84 + 0.14 * sx,
        );
        point(x + sx * (u - (sx === sz ? bevel : 0)), y, z + sz * (v - (sx === sz ? 0 : bevel)), tint);
      }
    }
    band(a, a + 8, 8);
    band(a + 8, a + 16, 8);
    cap(a + 16, point(x, h + 0.004, z, c, 1.16), 8);
  }
  function stairs(x, z, w) {
    at(x, z);
    tread(x, z, w - 0.045, 1.022, 0.036, 0x46374a);
    for (let j = 0; j < 4; j++) {
      const h = 0.091 - j * 0.012,
        v = z - 0.365 + 0.246 * j;
      tread(x, v, w - 0.165, 0.212, h, j % 2 ? 0xd28139 : 0xe3a04f);
      stem(
        x - w * 0.5 + 0.12,
        h - 0.007,
        v + 0.08,
        x + w * 0.5 - 0.12,
        h - 0.007,
        v + 0.08,
        0.018,
        0.02,
        0xffce61,
      );
      for (const dx of [-1, 1]) {
        const u = x + dx * (w * 0.5 - 0.178);
        pebble(u, h, v - 0.018, 0.034, 0.02, 0.033, 0x75452e, 6);
        fleck(u - dx * 0.12, h + 0.006, v - 0.037, 0.067, 0.01, 0xffc873);
      }
    }
    for (const dx of [-1, 1]) {
      const u = x + dx * (w * 0.5 - 0.062);
      stem(u, 0.091, z - 0.496, u, 0.053, z + 0.49, 0.077, 0.069, 0x36535b, 8);
      for (const dz of [-0.38, 0.38])
        stem(u, 0.06, z + dz, u, 0.159 - 0.05 * dz, z + dz, 0.044, 0.036, 0xf5aa42);
    }
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const t = tile(x, z);
      if (hop(t)) plug(x, z);
      if ((t === 0x2af || t === 0x217) && tile(x - 1, z) !== t) {
        const w = 1 + (tile(x + 1, z) === t ? 1 : 0);
        stairs(x + (w - 1) * 0.5, z, w);
      }
    }

  // A deep split in the red beds, with a second, dark basalt arch
  // inside the broken outer lip. Both warp and guard stand in the clear.
  function hideout(x, z) {
    for (const side of [-1, 1]) {
      crag(x + side * 1.13, z - 0.77, 0.59, 1.22, side === 1 ? 1.93 : 2.24, 0.8);
      crag(x + side * 1.47, z + 0.09, 0.51, 0.53, range(0.82, 1.14), 0.47);
      crag(x + side * 0.94, z + 0.15, 0.37, 0.41, range(0.68, 1.03), 0.84);
    }
    crag(x - 0.28, z - 1.96, 1.28, 0.55, 0.86, 0.9);
    crag(x + 0.92, z - 1.9, 0.54, 0.59, 0.72, 0.6);
    at(x, z);
    const shape = [
      [-0.72, -0.05],
      [-0.63, 0.63],
      [-0.72, 1.26],
      [-0.44, 1.74],
      [-0.11, 2.16],
      [0.28, 2.06],
      [0.61, 1.43],
      [0.66, 0.77],
      [0.74, -0.05],
    ];
    // Two nested chilled rims sweep off the high left shoulder. The
    // outside fold sinks into the pillars before reaching the doorway.
    let last;
    for (const [width, height, depth, c, fold] of [
      [1, 0.73, -1.52, 0x161125],
      [0.97, 1, -0.83, 0x281935],
      [1, 1.13, -0.28, 0x392033],
      [1.04, 1.21, -0.08, 0x673949],
      [1.11, 1.23, 0.032, 0x402c40],
      [1.31, 1.31, 0.066, 0xb8523a],
      [1.5, 1.32, -0.25, 0x703743, "rim"],
      [1.56, 1.05, -1.12, 0x663644, "back"],
      [1.51, 0.72, -1.74, 0x462f3b],
    ]) {
      const first = count();
      const outer = width >= 1.31;
      for (const [u, v] of shape) {
        const lift = outer ? smooth(v, 0.6, 2) * (0.14 * cos(7 * u + 2) - 0.12 * u) : 0;
        const drift = smooth(width, 1.31, 1.56) * smooth(v, 0.6, 2);
        point(
          x + u * width + 0.19 * drift,
          v * height + lift,
          z + depth + 0.11 * sin(7 * u + 2 * v) + drift * 0.18 * cos(9 * u),
          c,
          range(0.79, 1.16),
        );
      }
      if (last !== undefined) {
        if (fold) {
          const inner = last;
          const rim = fold === "rim";
          for (const [t, r, tint] of [
            [0.18, 0.028, rim ? 0xfd9354 : plum],
            [0.41, -0.037, 0x302639],
            [0.66, 0.064, 0x634354],
            [0.84, 0.078, 0x99606a],
          ]) {
            const row = count();
            for (let j = 0; j < shape.length; j++) {
              const [u, v] = shape[j],
                a = 3 * (inner + j),
                b = 3 * (first + j);
              const flow = sin(8 * u + v + (rim ? 0 : 2));
              const f = t + 0.145 * sin(PI * t) * flow;
              const along = (i) => batch.p[a + i] + f * (batch.p[b + i] - batch.p[a + i]);
              const swell = r * (1 + 0.62 * flow);
              point(
                along(0) + u * swell,
                along(1) + v * swell * 0.48,
                along(2) + swell,
                tint,
                0.8 + 0.34 * cos(6 * u + t),
              );
            }
            for (let j = 1; j < shape.length; j++) quad(last + j - 1, last + j, row + j, row + j - 1);
            last = row;
          }
        }
        for (let j = 1; j < shape.length; j++) quad(last + j - 1, last + j, first + j, first + j - 1);
      } else {
        const k = point(x, 0.82, z - 1.55, 0x140f26);
        for (let j = 1; j < shape.length; j++) tri(k, first + j, first + j - 1);
      }
      last = first;
    }
    // Rust-orange seams run through opposed slivers of obsidian. Their
    // slant echoes the peak over the door, even when the guard is present.
    for (const s of [-1, 1]) {
      // Bands of iron oxide pick out the two folds of the lintel.
      const crest = count();
      for (const [u, y, d, w] of [
        [0, 2.78, 0.17, 0.055],
        [0.24, 2.63, 0.18, 0.076],
        [0.56, 2.19, 0.17, 0.044],
        [0.78, 1.76, 0.12, 0.012],
      ]) {
        point(x + s * u, y - w, z + d, 0x6e2735);
        point(x + s * u, y, z + d + 0.024, 0xff6432);
        point(x + s * u, y + w * 0.58, z + d, 0xeb3b24);
      }
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 2; i++) {
          const k = crest + 3 * j + i;
          if (s > 0) quad(k, k + 3, k + 4, k + 1);
          else quad(k, k + 1, k + 4, k + 3);
        }
      for (let j = 0; j < 3; j++) {
        const u = x + s * (0.71 + 0.155 * j);
        const y = 0.51 + 0.33 * j;
        stem(u, y - 0.36, z + 0.1, u + s * 0.14, y + 0.3, z + 0.011, 0.13, 0.1, 0x583345, 5);
        stem(
          u - s * 0.041,
          y - 0.12,
          z + 0.222,
          u + s * 0.136,
          y + 0.25,
          z + 0.124,
          0.029,
          0.011,
          0xff6634,
          5,
        );
      }
      for (let j = 0; j < 8; j++) {
        const r = range(0.046, 0.155);
        pebble(
          x + s * range(0.59, 1.33),
          0.005,
          z + range(0.27, 0.51),
          r * 1.15,
          r,
          r,
          pick([plum, clay, 0x792f3b]),
        );
      }
    }
  }
  const entry = map.warps.find((w) => w.to === "24.86");
  hideout(entry.x, entry.z);

  // At the two map transitions, little red wind pennants are tied to
  // stone cairns on the shoulders. No furniture in either warp lane.
  function cairn(x, z, k, s, base) {
    at(x, z);
    const h = 1.12 * k,
      pole = base + h;
    stem(x, 0, z, x + 0.06 * s, pole, z, 0.061 * k, 0.04 * k, 0x713f38, 7);
    for (let j = 0; j < 4; j++) {
      const r = (0.32 - 0.057 * j) * k;
      pebble(
        x + wiggle(0.05),
        base + 0.124 * j * k,
        z,
        r,
        0.188 * k,
        r * 0.8,
        [plum, 0xa9563d, 0xe68b4b, 0xffd587][j],
      );
    }
    for (const t of [0.68, 0.89, 0.935])
      stem(
        x + s * 0.06 * t,
        base + h * t,
        z,
        x + s * 0.06 * t,
        base + h * (t + 0.037),
        z,
        0.061 * k,
        0.061 * k,
        0xffd67a,
      );
    const first = count();
    for (let j = 0; j < 7; j++) {
      const t = j / 6,
        u = x + s * (0.054 + t * 0.53 * k),
        v = z + k * (0.085 * sin(8 * t) + 0.09 * t);
      const y = base + h * (0.89 + 0.048 * sin(5 * t) - 0.1 * t);
      point(u, y - h * (0.22 - 0.123 * t), v, 0xb12725);
      point(u, y - h * 0.046, v + 0.012, 0xef4625);
      point(u, y, v, 0xffbc40);
      if (j)
        for (let b = 0; b < 2; b++) {
          const a = first + 3 * j + b;
          if (s > 0) quad(a - 3, a, a + 1, a - 2);
          else quad(a - 3, a - 2, a + 1, a);
        }
    }
  }
  for (const s of [-1, 1]) {
    cairn(13.5 + 1.42 * s, 6.82, 1.57, s, 0.98);
    cairn(14.5 + 1.22 * s, 39.77, 1.1, s, 0);
  }

  // Cupped, wind-bent leaves. The colour changes along the bend so the
  // underskirt stays dark even on a very pale, ash-covered plant.
  function leaves(x, y, z, h, r, n, shade, mid, tip) {
    const phase = range(0, tau);
    for (let j = 0; j < n; j++) {
      const a = phase + j * 2.4 + wiggle(0.3),
        u = cos(a),
        v = sin(a);
      const k = range(0.66, 1.13),
        l = h * k,
        d = r * range(0.56, 1.27);
      const w = min(0.092, (h + r) * 0.12) * range(0.74, 1.16);
      const p = count(),
        q = range(0.83, 1.18);
      for (const s of [-1, 1]) point(x - v * w * 0.49 * s, y, z + u * w * 0.49 * s, shade);
      for (const s of [-1, 1])
        point(x + u * d * 0.35 - v * w * s, y + l * 0.68, z + v * d * 0.35 + u * w * s, mid, q + 0.11 * s);
      point(x + u * d * 0.32, y + l * 0.77, z + v * d * 0.32, mid, q * 1.19);
      point(x + u * d + 0.17 * l, y + l, z + v * d, tip, q);
      tri(p, p + 1, p + 4);
      tri(p, p + 4, p + 2);
      tri(p + 1, p + 3, p + 4);
      tri(p + 2, p + 4, p + 5);
      tri(p + 4, p + 3, p + 5);
    }
  }
  // Branches of the upper grove collect powder on their sunward tips.
  // Several interleaved, drooping whorls make a soft lobed outline.
  function ashTree(x, z, k) {
    at(x, z);
    const yaw = range(0, tau),
      bark = 0x593943;
    const end = x + wiggle(0.14) * k;
    stem(x, 0, z, end, 1.91 * k, z, 0.189 * k, 0.071 * k, bark, 8);
    const haze = smooth(z + wiggle(2), 6, 24);
    const cool = mix(0x355060, pine, haze);
    const dust = mix(0xf2d8bd, 0xbcd374, haze * 0.78);
    const sage = mix(0x819599, 0x57935b, haze);
    for (let i = 0; i < 5; i++) {
      const a = yaw + (tau * i) / 5;
      stem(x, k * 0.44, z, x + 0.49 * k * cos(a), 0.01, z + 0.49 * k * sin(a), 0.11 * k, 0.045 * k, bark);
    }
    for (let i = 0; i < 4; i++) {
      const branches = [7, 6, 5, 3][i],
        w = k * (1.01 - 0.133 * i);
      const y = k * (0.82 + 0.48 * i);
      const top = i === 3 ? dust : mix(sage, dust, 0.46 + 0.14 * i);
      const base = mix(cool, sage, 0.12 * i);
      for (let j = 0; j < branches; j++) {
        const a = yaw + (tau * j) / branches + i * 2.04;
        const dx = cos(a),
          dz = sin(a),
          r = w * range(0.5, 0.71);
        const u = end + dx * r,
          v = z + dz * r,
          h = y + wiggle(0.11) * k;
        if (i === 0) stem(x, 0.47 * k, z, u, h + 0.124 * k, v, 0.075 * k, 0.041 * k, bark, 5);
        const start = count(),
          n = 8;
        for (const [scale, lift, c] of [
          [0.57, -0.088, base],
          [1, 0.092, base],
          [0.94, 0.227, sage],
          [0.64, 0.34, top],
        ]) {
          const first = count();
          for (let m = 0; m < n; m++) {
            const t = (m * tau) / n;
            const off = (0.52 * scale * cos(t) - 0.59 * lift) * w,
              side = 0.52 * w * scale * sin(t);
            point(
              u + dx * off - dz * side,
              h + lift * k - 0.35 * off + wiggle(0.055) * w,
              v + dz * off + dx * side,
              c,
              range(0.8, 1.16),
            );
          }
          if (first !== start) band(first - n, first, n);
        }
        cap(start + 3 * n, point(u - 0.32 * dx * w, h + 0.58 * k, v - 0.32 * dz * w, dust), n);
        // Separate, slightly upturned leaf fans break the outer silhouette.
        if (sin(a) > -0.62) {
          leaves(u + 0.29 * dx * w, h + 0.1 * k, v + 0.29 * dz * w, 0.217 * k, 0.24 * w, 4, base, top, dust);
          leaves(u - 0.09 * dx * w, h + 0.347 * k, v - 0.09 * dz * w, 0.23 * k, 0.29 * w, 5, sage, top, dust);
        }
      }
    }
    pebble(end, 2.39 * k, z, 0.46 * k, 0.52 * k, 0.43 * k, dust, 10);
  }
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const t = tile(x, z);
      if (t === 0x2c0 || t === 0x2c2 || t === 0x2ce) {
        const u = x + 0.5 + wiggle(0.1),
          v = z + 0.48 + wiggle(0.11);
        const size = range(0.81, 1.18);
        if (x === 6 && z === 20) ashTree(u - 0.32, v + 0.17, 0.56);
        else ashTree(u, v, size);
      }
      if (t === 0x2d8 || t === 0x1d4 || t === 0x1d6) {
        const u = x + 0.5 + wiggle(0.095),
          v = z + 0.46 + wiggle(0.14);
        let scale = range(0.7, 0.99);
        // Cut the two foreground crowns back from the pickup and drop.
        if (t === 0x2d8 && x === 22) scale = 0.42;
        if (t === 0x2d8 && (x === 15 || x === 17)) scale = 0.48;
        if (z === 38 || z === 40) scale = 0.61;
        const gate = (z === 40 || z === 42) && (x === 12 || x === 16);
        tree(gate ? u + Math.sign(u - 14.5) * 0.48 : u, v, gate ? 0.46 : scale);
        at(u, v);
        for (let j = 0; j < 6; j++) {
          const a = (tau * j) / 6;
          const px = u + 0.56 * cos(a),
            pz = v + 0.52 * sin(a);
          pebble(px, 0.006, pz, 0.31, range(0.22, 0.37), 0.29, pick([0x36714b, moss, pine]));
          leaves(px, 0.16, pz, 0.29, 0.24, 7, pine, moss, citrus);
        }
      }
    }

  // Four distinct encounter patches. Leave room to see boots on the
  // little strip beside the first climb and on the approach to Route 112.
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const t = tile(x, z);
      if (!grass(t)) continue;
      const ash = t === 0x207;
      at(x, z, 6);
      for (let j = 0; j < 25; j++) {
        const u = x - 0.4 + 0.2 * (j % 5) + wiggle(0.09),
          v = z - 0.4 + 0.2 * floor(j / 5) + wiggle(0.09);
        const h = range(0.24, 0.46) + 0.037 * cos(6 * u + 4 * v);
        leaves(
          u,
          0.011,
          v,
          h,
          range(0.11, 0.24),
          6,
          pine,
          ash ? pick([0x6b9080, 0x809682, 0xa2aba2]) : pick([0x35833d, 0x539e34, 0x5da939]),
          ash ? pick([0xfce5c6, 0xe5d6cb, 0xb4cbc9]) : pick([0xc4de41, 0x8cce39, 0xefe166]),
        );
      }
    }

  // Drifts of scree, alpine rosettes and red-hot pokers take root in
  // sheltered pockets, leaving the worn lane and all script positions clear.
  function bloom(x, z, k) {
    at(x, z);
    leaves(x, 0.01, z, 0.28 * k, 0.28 * k, 9, 0x274949, 0x468053, 0xbecf49);
    for (let i = 0; i < 3; i++) {
      const u = x + wiggle(0.14),
        v = z + wiggle(0.135),
        h = range(0.31, 0.62) * k;
      stem(x, 0.04, z, u, h, v, 0.014, 0.009, 0x608131, 4);
      for (let j = 0; j < 3; j++) {
        const r = k * (0.062 - j * 0.012);
        pebble(u, h + k * 0.066 * j, v, r, 0.115 * k, r, [0xcd3528, 0xff6722, 0xffca43][j], 5);
      }
    }
  }
  for (let z = 3; z < 41; z++)
    for (let x = 5; x < 25; x++) {
      const t = tile(x, z);
      if (t !== 0x271 && t !== 0x2de && t !== 0x2df && t !== 1 && t !== 0x1ce && t !== 0x1cf) continue;
      if (map.solid(x, z)) continue;
      for (const [dx, dz] of [
        [0, -1],
        [1, 0],
        [-1, 0],
        [0, 1],
      ]) {
        const neighbor = tile(x + dx, z + dz);
        if (!map.solid(x + dx, z + dz) || neighbor === 0x271) continue;
        const ledge = lip(neighbor);
        const u = x + 0.44 * dx + wiggle(0.24) * dz,
          v = z + 0.44 * dz + wiggle(0.26) * dx;
        at(u, v);
        for (let j = 0; j < (ledge ? 3 : 7); j++) {
          const px = u + dz * wiggle(0.34) - dx * random() * 0.123;
          const pz = v + dx * wiggle(0.34) - dz * random() * 0.123;
          const r = range(0.046, 0.166) * (ledge ? 0.61 : 1);
          const c =
            z < 16 ? pick([0x79647a, 0xad8480, 0xe3b18c]) : pick([0x8e4940, 0xb85a37, 0x74414a, 0xe7964a]);
          pebble(px, 0.008, pz, r * 1.28, r * range(0.48, 1.19), r, c, 6);
        }
        if (random() < (ledge ? 0.46 : 0.91)) {
          const k = range(0.6, 1.19) * (ledge ? 0.58 : 1);
          for (let j = 0; j < 3; j++) {
            const px = u + wiggle(0.17),
              pz = v + wiggle(0.13);
            leaves(
              px,
              0.016,
              pz,
              range(0.18, 0.34) * k,
              0.215 * k,
              7,
              pine,
              z < 13 ? 0x86886c : moss,
              z < 13 ? 0xffdb91 : citrus,
            );
          }
          if (!ledge && random() < 0.2 && wear(u, v) > 0.13) bloom(u, v, k);
        }
      }
    }
  // Warm grass returns at the foot of the pass.
  for (let i = 0; i < 760; i++) {
    const x = range(7.5, 21.5),
      z = range(37.42, 43.5);
    if (wear(x, z) < 0.04 || tile(x, z) === 0x2af) continue;
    at(x, z, 6);
    leaves(x, 0.01, z, range(0.082, 0.23), range(0.05, 0.16), 4, 0x427431, 0x85b536, 0xc5dc58);
    if (random() < 0.11) flower(x, z, pick([0xffeeae, 0xffbd23, 0xff7646]));
  }

  // Ferns spilling over the shaded shelves. Each opposing pair of pinnae
  // grows from a common midrib and turns down as the frond uncurls.
  function fern(x, y, z, k) {
    at(x, z);
    const phase = range(0, tau);
    for (let i = 0; i < 6; i++) {
      const a = i * 2.4 + phase,
        u = cos(a),
        v = sin(a);
      const l = k * range(0.29, 0.59),
        h = k * range(0.23, 0.47);
      const leaf = mix(0x278054, 0x91b731, random());
      const tint = (t) => mix(leaf, 0xe1e84e, t * t * 0.8);
      const first = count();
      for (let j = 0; j <= 6; j++) {
        const t = j / 6,
          d = l * t * (0.48 + 0.52 * t);
        const px = x + d * u,
          pz = z + d * v,
          py = y + h * (2.9 * t - 2.36 * t * t);
        const c = tint(t),
          r = 0.013 * k;
        for (const s of [-1, 1]) point(px - s * v * r, py, pz + s * u * r, c);
        if (!j) continue;
        const p = first + 2 * j;
        quad(p - 2, p - 1, p + 1, p);
      }
      for (let j = 1; j < 6; j++) {
        const t = j / 6,
          d = l * t * (0.48 + 0.52 * t);
        const w = k * (0.113 - 0.055 * t),
          c = tint(t);
        for (const s of [-1, 1]) {
          const p = first + 2 * j + (s === 1 ? 1 : 0);
          const dx = x + (d + 0.081 * k) * u,
            dz = z + (d + 0.081 * k) * v;
          const py = y + h * (2.9 * t - 2.36 * t * t);
          const q = point(dx - s * v * w, py - 0.02 * k, dz + s * u * w, c, 1.13);
          const m = point(dx - s * v * w * 0.43, py + 0.027 * k, dz + s * u * w * 0.43, c, 0.92);
          if (s === 1) quad(p, q, m, p + 2);
          else quad(p, p + 2, m, q);
        }
      }
    }
  }
  for (const [x, y, z, r] of shelves) {
    if (random() > 0.54 || (abs(x - 16) < 1.69 && abs(z - 17) < 1.45)) continue;
    at(x, z);
    const ash = z < 13;
    const k = min(1, r * 2.2);
    for (let j = 0; j < 4; j++) {
      const u = x + wiggle(0.21) * k,
        v = z + wiggle(0.19) * k;
      const c = ash ? pick([0x9d8f77, 0xbcb194, 0x979580]) : pick([0x60883b, 0x92a331, 0xb1b83f]);
      pebble(u, y * 0.947, v, 0.164 * k, 0.092 * k + 0.08 * y, 0.116 * k, c, 6);
    }
    if (random() < 0.43 && !ash) fern(x, y, z, k * 0.78);
    else leaves(x, y, z, 0.19 * k, 0.23 * k, 9, pine, ash ? 0x94a193 : moss, ash ? 0xffdfa2 : citrus);
  }
  for (const [x, z, k] of [
    [10.46, 7.46, 0.82],
    [12.1, 7.56, 0.89],
    [15.27, 7.55, 0.87],
    [19.47, 8.46, 0.89],
    [7.34, 10.4, 0.86],
    [10.32, 13.46, 0.89],
    [15.31, 13.36, 0.94],
    [20.4, 12.63, 0.78],
    [11.12, 18.33, 1.08],
    [12.19, 18.41, 0.82],
    [14.94, 18.42, 0.86],
    [17.49, 18.42, 1.07],
    [19.53, 18.46, 0.83],
    [22.67, 19.4, 0.97],
    [7.47, 20.57, 0.86],
    [19.55, 21.77, 0.92],
    [13.55, 24.24, 1.04],
    [11.54, 25.22, 0.94],
    [21.77, 25.47, 0.78],
    [7.5, 27.32, 0.89],
    [12.24, 27.36, 0.98],
    [21.51, 29.06, 0.9],
    [6.32, 30.4, 1.02],
    [17.5, 31.55, 0.97],
    [15.16, 33.31, 1.04],
    [8.73, 35.54, 1],
    [12.6, 36.5, 0.88],
    [17.31, 36.52, 0.78],
    [12.6, 37.47, 1.18],
    [16.32, 37.27, 1.04],
    [17.33, 39.8, 0.89],
  ]) {
    fern(x, 0.016, z, k);
    bloom(x + wiggle(0.19), z + wiggle(0.09), k * 0.9);
  }
  // Windrows of powder, shattered scoria and short sedges continue
  // the pass into the gap above the northern arrow warp.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 22; i++) {
      const z = range(-3.8, 4.25),
        x = 13.5 + s * (range(1.32, 2.61) + 0.25 * sin(z * 2));
      const r = range(0.15, 0.67);
      at(x, z);
      pebble(x, 0.003, z, r, 0.66 * r, r * 1.19, pick([0x966762, 0xb98478, 0x66515f, 0xc5a699]));
      leaves(x, 0.023, z + 0.91 * r, 0.28, 0.22, 8, 0x464455, 0xa69a86, 0xffda98);
    }
    for (let i = 0; i < 135; i++) {
      const z = range(-3, 4.4),
        x = 13.5 + s * (range(0.36, 1.89) + 0.29 * sin(z * 2.16));
      at(x, z, 1);
      fleck(x, 0.016, z, range(0.035, 0.147), 0.42 * sin(i), pick([0xad8b85, 0xffdcbb, 0xbe9d95]));
    }
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { kind, p, c, index } of bins.values()) {
    if (!index.length) continue;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(index);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.userData.fieldMaterial = kind;
    mesh.castShadow = kind === 0;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
}
