// The land beyond a map. Every side without a neighbour is carried on far
// enough for the tallest portrait, landscape and unfolded views without fog:
// it falls away to the south, so nothing there rises in front of the player,
// climbs to a wooded ridge in the north, which closes the view, and swells
// gently to either side. Shapes come from the caller, only the lay is here.

const { min, max, abs, sin, cos, floor, hypot, round, PI } = Math;
const smooth = (x, a, b) => {
  const k = min(1, max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
export const reach = { north: 46, south: 17, west: 25, east: 25 };
// A model is stored once for each of these base heights. The scale takes up
// the rest, since a placed copy has no height of its own.
// Width and height of the plants out there: broad and tall trees, shrubs.
export const crowns = { broad: [1, 1], tall: [0.72, 1.32], shrub: [0.5, 0.36] };
const steps = [-2.4, -1.6, -1.05, -0.6, 0.6, 1.1, 1.9, 3.2, 5.4];

export function neighbours(map) {
  return map.connections
    .filter((c) => c.direction <= 4)
    .map(({ direction: d, offset: o, to }) => {
      const s = map.dimensions(to);
      return {
        x: d < 3 ? o : d === 3 ? -s.width : map.width,
        z: d > 2 ? o : d === 2 ? -s.height : map.height,
        w: s.width,
        h: s.height,
      };
    });
}
const away = (r, x, z) =>
  hypot(max(0, r.x - 0.5 - x, x - r.x - r.w + 0.5), max(0, r.z - 0.5 - z, z - r.z - r.h + 0.5));

export function borderland(map, root, T) {
  const { width, height } = map,
    own = { x: 0, z: 0, w: width, h: height },
    joins = neighbours(map);
  const gap = (x, z) => joins.reduce((d, r) => min(d, away(r, x, z)), 99);
  // What a map script already built out there keeps its place.
  const built = new Map(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  root.updateMatrixWorld(true);
  root.traverseVisible((m) => {
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position,
      tint = m.geometry.attributes.color,
      q = m.geometry.index,
      n = q ? q.count : p.count,
      at = (v, i) => v.fromBufferAttribute(p, q ? q.getX(i) : i).applyMatrix4(m.matrixWorld);
    for (let i = 0; i < n; i += 3) {
      const s = q ? q.getX(i) : i,
        sea = tint && tint.getZ(s) > 0.8 * max(tint.getX(s), tint.getY(s));
      at(a, i);
      at(b, i + 1);
      at(c, i + 2);
      if (
        min(a.x, b.x, c.x) > -0.5 &&
        max(a.x, b.x, c.x) < width - 0.5 &&
        min(a.z, b.z, c.z) > -0.5 &&
        max(a.z, b.z, c.z) < height - 0.5
      )
        continue;
      const g = min(
        40,
        1 +
          floor(
            max(hypot(a.x - b.x, a.z - b.z), hypot(a.x - c.x, a.z - c.z), hypot(b.x - c.x, b.z - c.z)) * 1.6,
          ),
      );
      for (let j = 0; j <= g; j++)
        for (let k = 0; k <= g - j; k++) {
          const u = j / g,
            v = k / g,
            w = 1 - u - v,
            key = round(a.x * w + b.x * u + c.x * v) + "," + round(a.z * w + b.z * u + c.z * v),
            y = a.y * w + b.y * u + c.y * v,
            old = built.get(key);
          if (!old) built.set(key, [y, y, sea]);
          else {
            old[2] ||= sea;
            old[0] = min(old[0], y);
            old[1] = max(old[1], y);
          }
        }
    }
  });
  const taken = (x, z) => built.get(round(x) + "," + round(z));
  // A flat apron drawn by the map itself may still carry trees.
  const level = (x, z) => {
    const t = taken(x, z);
    return t && !t[2] && t[1] - t[0] < 0.15 && abs(t[1]) < 0.12;
  };
  function lie(x, z) {
    const n = max(0, -0.5 - z),
      s = max(0, z - height + 0.5),
      side = max(0, -0.5 - x, x - width + 0.5),
      d = away(own, x, z);
    const roll = 0.5 + 0.3 * sin(x * 0.19 + 1.7 * sin(z * 0.11)) + 0.2 * cos(z * 0.23 - x * 0.13);
    let y =
      (4.4 + 2.6 * roll) * smooth(n, 5, 31) +
      (0.7 + 1.5 * roll) * smooth(side, 4, 17) * (1 - smooth(s, 0, 6)) -
      2.3 * smooth(s, 0.7, 7.5) * (0.8 + 0.3 * roll);
    y += 0.24 * smooth(d, 1.5, 6) * sin(x * 0.7 + 0.6 * sin(z)) * cos(z * 0.6 - x * 0.2);
    // Two maps meet at the same level along the line between them.
    return y * smooth(gap(x, z) - d, 0, 7) - 0.004 * d;
  }
  // Mine to draw: outside, not inside a neighbour and not nearer to one.
  const mine = (x, z, slack = 0) => {
    const d = away(own, x, z);
    return d > 0 && gap(x, z) > max(0, d - slack);
  };
  // Keep under whatever a map script or the sea already shows here. Taken at a
  // corner from all four tiles round it, so that no step opens between tiles.
  function floorAt(u, v) {
    let y = 99;
    for (const x of [u - 0.5, u + 0.5])
      for (const z of [v - 0.5, v + 0.5]) {
        if (inside(x, z)) continue;
        const there = taken(x, z);
        if (there) y = min(y, there[0] - 0.3);
        else if (wet(x, z) && away(own, x, z) < 12) y = min(y, -0.3);
      }
    return y;
  }
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const brim = (x, z) => map.water(min(width - 1, max(0, round(x))), min(height - 1, max(0, round(z))));
  function wet(x, z) {
    return map.afloat?.(x, z) ?? brim(x, z);
  }
  const bounds = { x0: -reach.west, x1: width + reach.east, z0: -reach.north, z1: height + reach.south };

  // Open sea all round: no land follows, and the map draws its own horizon.
  let rim = 0,
    sea = 0;
  for (let x = -1; x <= width; x++)
    for (let z = -1; z <= height; z++) {
      if (inside(x, z) || gap(x, z) < 1) continue;
      rim++;
      if (brim(x, z)) sea++;
    }
  if (sea > 0.6 * rim) return null;

  // Where things stand. A wood of uneven depth closes the edge. Behind it lie
  // stands of old trees, thickets of young ones and glades with shrubs and
  // stones, each some five to ten tiles across, so that no two views repeat.
  // age: 0 young ... 1 old. kind: broad, tall, shrub or stone.
  const wave = (x, z, k, s) =>
    0.5 +
    0.25 * sin(x * k + 2.1 * sin(z * k * 0.6 + s)) +
    0.25 * cos(z * k * 1.1 + s - 1.7 * sin(x * k * 0.7));
  function woods(rand, open) {
    const spots = [],
      s = map.number * 1.7;
    const free = (u, v) =>
      mine(u, v) &&
      gap(u, v) >= 0.9 &&
      !(taken(u, v) && !level(u, v)) &&
      !(wet(u, v) && away(own, u, v) < 9) &&
      open(u, v);
    // Someone on this tile, here or in the map next door, must stay in view.
    const stands = (x, z) => (inside(x, z) ? map.water(x, z) || !map.solid(x, z) : gap(x, z) === 0);
    // Does the crown lie on a line from the camera to the legs, chest or head
    // of someone standing there? The camera looks from 14 tiles south and 15 up.
    const covers = (u, v, kind, step, scale) => {
      const [wide, tall] = crowns[kind],
        r = 2.35 * wide * scale + 0.35,
        h = 1.5 * tall * scale + 0.35,
        y = step + 2.54 * tall * scale;
      const deep = max(0, (y + h) / 0.95) + r;
      for (let z = floor(v - deep); z <= v + r; z++)
        for (let x = floor(u - r - 1); x <= u + r + 2; x++) {
          if (!stands(x, z)) continue;
          // The camera leans toward the middle of the map one stands on. For a
          // tile next door, whose middle is not known here, try either side.
          const leans = inside(x, z)
            ? [min(0.78, max(-0.78, (width / 2 - 0.5 - x) * 0.11))]
            : [-0.78, 0, 0.78];
          for (const foot of [0.3, 0.9, 1.7])
            for (const side of [-0.35, 0.35])
              for (const lean of leans) {
                const a = [(x + side - u) / r, (foot - y) / h, (z - v) / r],
                  b = [(lean - side) / r, (14.9 - foot) / h, 14 / r];
                const t = max(
                  0,
                  -(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (b[0] ** 2 + b[1] ** 2 + b[2] ** 2),
                );
                if (hypot(a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t) < 1) return true;
              }
        }
      return false;
    };
    // Closer than this to a taller neighbour a tree would grow into its crown.
    const room = (u, v, r) => !spots.some((p) => p.r && hypot(p.x - u, p.z - v) < 0.5 * (p.r + r));
    const put = (u, v, kind, size, r) => {
      const y = level(u, v) ? 0 : lie(u, v),
        d = away(own, u, v);
      // Size follows from the stored height, so choose the height that suits.
      const step =
        abs(y) < 0.36
          ? 0
          : steps
              .filter((q) => q * y > 0 && y / q > 0.62 && y / q < 1.5)
              .sort((p, q) => abs(y / p - size) - abs(y / q - size))[0];
      if (step === undefined) return true;
      const scale = step ? y / step : size;
      if (kind !== "stone" && d < 14 && covers(u, v, kind, step, scale)) return false;
      return !!spots.push({ x: u, z: v, d, kind, step, scale, r });
    };
    for (let z = bounds.z0 + 2; z < bounds.z1 - 1; z += 1.25)
      for (let x = bounds.x0 + 1; x < bounds.x1 - 1; x += 1.25) {
        const u = x + rand(-0.6, 0.6),
          v = z + rand(-0.6, 0.6),
          roll = rand(),
          d = away(own, u, v);
        if (d < 0.9 || !free(u, v)) continue;
        const belt = 2.6 + 3.4 * wave(u, v, 0.33, s),
          glade = wave(u, v, 0.27, s + 3),
          age = smooth(wave(u, v, 0.41, s + 7), 0.25, 0.75);
        if (d > belt && glade < (v > height && d < 9 ? 0.24 : 0.4)) {
          // A glade: open ground, a few shrubs toward its rim, now and then a stone.
          if (d < 24 && roll < 0.05 + 0.16 * smooth(glade, 0.22, 0.4) && room(u, v, 1.1))
            put(u, v, roll < 0.03 ? "stone" : "shrub", rand(0.7, 1.2), 1.1);
          continue;
        }
        const size = 0.72 + 0.5 * age + rand(-0.12, 0.16),
          r = (d < belt ? 1.75 : 2.3) * size * (d > 16 ? 1.25 : 1);
        if (!room(u, v, r) || put(u, v, wave(u, v, 0.37, s + 11) > 0.62 ? "tall" : "broad", size, r))
          continue;
        // Where a tree would hide someone, a shrub that does not takes its place.
        for (const low of [rand(0.85, 1.25), rand(0.45, 0.7)]) if (put(u, v, "shrub", low, low)) break;
      }
    return spots;
  }
  return {
    T,
    lie,
    sunk: map.afloat,
    floor: floorAt,
    level,
    mine,
    inside,
    taken,
    wet,
    woods,
    bounds,
    away: (x, z) => away(own, x, z),
    gap,
  };
}

// Raise a model to one of the stored heights, its foot a little in the ground.
export function lifted(batches, step) {
  for (const b of batches) for (let i = 1; i < b.points.length; i += 12) b.points[i] += step - 0.06;
  return batches;
}
// The ground itself, in large pieces: it is plain and always seen together.
export function slopes(land, { instance, Batch, material, point }) {
  const { bounds } = land,
    size = 16,
    e = 0.35;
  for (let bz = bounds.z0; bz < bounds.z1; bz += size)
    for (let bx = bounds.x0; bx < bounds.x1; bx += size) {
      const g = new Batch(material, 0),
        cx = bx + size / 2,
        cz = bz + size / 2;
      for (let z = bz; z < min(bz + size, bounds.z1); z++)
        for (let x = bx; x < min(bx + size, bounds.x1); x++) {
          if (land.inside(x, z) || !land.mine(x, z, 1.5)) continue;
          const base = g.count;
          for (const [i, j] of [
            [0, 0],
            [1, 0],
            [0, 1],
            [1, 1],
          ]) {
            const u = x + i - 0.5,
              v = z + j - 0.5,
              y = land.lie(u, v);
            const n = new land.T.Vector3(
              land.lie(u - e, v) - land.lie(u + e, v),
              2 * e,
              land.lie(u, v - e) - land.lie(u, v + e),
            ).normalize();
            point(g, u - cx, min(y, land.floor(u, v)), v - cz, u, v, n);
          }
          g.indices.push(base + 3, base + 2, base, base + 3, base, base + 1);
          // Where the land lies lower than the map, close the step below its edge.
          for (const [i, j, ax, az, bx2, bz2] of [
            [0, -1, -0.5, -0.5, 0.5, -0.5],
            [0, 1, 0.5, 0.5, -0.5, 0.5],
            [-1, 0, -0.5, 0.5, -0.5, -0.5],
            [1, 0, 0.5, -0.5, 0.5, 0.5],
          ]) {
            if (!land.inside(x + i, z + j) || land.sunk?.(x, z)) continue;
            const from = g.count,
              up = new land.T.Vector3(0, 1, 0);
            for (const [u, v] of [
              [x + ax, z + az],
              [x + bx2, z + bz2],
            ]) {
              const y = min(land.lie(u, v), land.floor(u, v));
              point(g, u - cx, -0.004, v - cz, u, v, up);
              point(g, u - cx, y - 0.05, v - cz, u, v, up);
            }
            g.indices.push(from, from + 1, from + 2, from + 2, from + 1, from + 3);
          }
        }
      if (g.count) instance("slope:" + bx + "," + bz, () => [g], cx, cz, 0, 1);
    }
}

// Bring soil and grass to one shade over the last rows before a join, whoever
// drew them. Works on the finished ground, so it holds for every map script.
export function meet(map, root, batches, T, { grass, soil }) {
  const joins = neighbours(map),
    p = new T.Vector3();
  if (!joins.length) return;
  function shade(x, y, z, r, g, b, set) {
    if (abs(y) > 0.005) return;
    const w =
      1 -
      smooth(
        joins.reduce((d, q) => min(d, away({ x: q.x, z: q.z, w: q.w, h: q.h }, x, z)), 99),
        0.4,
        3.8,
      );
    if (w <= 0) return;
    // Leave water, stone and paving alone.
    if (b > 0.75 * max(r, g)) return;
    const k = smooth((r - g) / max(0.02, r + g), -0.1, 0.14),
      mix = (a, i) => a + (grass[i] + (soil[i] - grass[i]) * k - a) * w;
    set(mix(r, "r"), mix(g, "g"), mix(b, "b"));
  }
  root.updateMatrixWorld(true);
  root.traverseVisible((m) => {
    const a = m.isMesh && m.userData.fieldMaterial === 1 && m.geometry.attributes,
      c = a?.color;
    if (!c) return;
    for (let i = 0; i < c.count; i++) {
      p.fromBufferAttribute(a.position, i).applyMatrix4(m.matrixWorld);
      shade(p.x, p.y, p.z, c.getX(i), c.getY(i), c.getZ(i), (r, g, b) => c.setXYZ(i, r, g, b));
    }
  });
  for (const { points: q } of batches)
    for (let i = 0; i < q.length; i += 12)
      shade(q[i], q[i + 1], q[i + 2], q[i + 6], q[i + 7], q[i + 8], (r, g, b) => {
        q[i + 6] = r;
        q[i + 7] = g;
        q[i + 8] = b;
      });
}
