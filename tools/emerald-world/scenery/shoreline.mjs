// Coasts, lakes and rivers with one smooth outline, for any map.
//
// The cartridge says which tiles one walks and which one surfs. Between the
// two rows of tile centres lies a corridor. The outline is a signed distance
// field relaxed inside that corridor, so it may leave the tile border but can
// never reach a walker's or a surfer's feet. Everything is worked out from the
// tiles of all maps around, in the same way on both sides of a map border.
//
// A region file asks for it with one line:
//   export const shore = { kind: "beach" | "cliff" | "lake" | "river" }
// and may add
//   sand(map)    (x, z) => bool   tiles of the beach, besides the cartridge's own sand
//   water(map)   (x, z) => bool   tiles of water, where the cartridge's behaviour is not enough
//   firm(map)    (x, z) => bool   solid tiles the outline must stay in front of, like a bluff behind a beach
//   beyond(x, z)                  true or false: does water go on past the edge of the land?
//   froth        (x, z) => 0..1   more foam on the water, say below a fall
//   flow         [x, z]           which way a river runs, in tiles; default south
//   lip          greatest height of a turf bank, 1 = no limit
//   bank(map)    (x, z) => bool   where a turf bank may stand; default wherever bare ground meets water
//   depth        number           scales how fast the bed falls away
//   keep(x, z)                    true where the map's own flat pieces stay, like a mosaic in the sand
//   trim: false                   keep the map's own flat water and sand under this one
// Other water on the same map, such as a wood pond near the sea, goes into a
// second list with a `water` test each:
//   export const pools = [{ kind: "lake", water: … }]
// The region's function gets { out, rock, cover, waterline } as its second argument.
// Neighbouring maps must be compiled together: each looks at the other's tiles.
// Vertices are described in ios/Packages/Emerald/Sources/MapWater.metal.
import {
  Batch,
  LEAF,
  PROP,
  ROCK,
  bell,
  cos,
  dice,
  fbm,
  floor,
  hypot,
  ink,
  lerp,
  max,
  min,
  mix,
  noise,
  round,
  sat,
  sin,
  smooth,
  sqrt,
  tau,
  tint,
} from "./natureKit.mjs";
import { boulder } from "./natureLand.mjs";
import { driftwood, marram, pebble, scallop, starfish, wrack } from "./natureFlora.mjs";

const SEA = 48,
  POND = 49;
const N = 8; // field samples a tile
const PAD = 16; // tiles seen beyond the map
export const waterline = -0.04; // surfers ride at .028, walkers stand at 0
// dry, ankle, surf: how far out from the waterline a foot may stand on land and
// in the shallows, and how far out at least a surfer rides. under: water runs on
// under a wall instead of stopping before it. wander: how freely the line bends.
const kinds = {
  beach: { salt: true, dry: -0.25, surf: 0.32, ankle: 0.26, under: false, steep: 0, wander: 1 },
  cliff: { salt: true, dry: -0.28, surf: 0.34, ankle: 0.26, under: true, steep: 1, wander: 0.35 },
  lake: { salt: false, dry: -0.21, surf: 0.23, ankle: 0.2, under: false, steep: 0, wander: 1 },
  river: { salt: false, dry: -0.21, surf: 0.23, ankle: 0.2, under: true, steep: 0.5, wander: 0.7 },
};
const bridges = (b) => (b >= 0x70 && b <= 0x7f) || b === 0x2b || (b >= 0xd3 && b <= 0xd7),
  diving = (b) => b === 0x11 || b === 0x12 || b === 0x14;

// ---- the world round a map ---------------------------------------------------
const shift = (c, map, to) => [
  c.direction < 3 ? c.offset : c.direction === 3 ? -to.width : map.width,
  c.direction > 2 ? c.offset : c.direction === 2 ? -to.height : map.height,
];
const seen = new Map();
function neighbours(map, inspect) {
  const look = (key) => (seen.has(key) || seen.set(key, inspect(key)), seen.get(key));
  const placed = new Map([[map.key, { map, x: 0, z: 0 }]]),
    queue = [map.key];
  while (queue.length) {
    const from = placed.get(queue.shift());
    for (const c of from.map.connections) {
      if (c.direction > 4 || placed.has(c.to)) continue;
      const to = look(c.to),
        [dx, dz] = shift(c, from.map, to);
      placed.set(c.to, { map: to, x: from.x + dx, z: from.z + dz });
      queue.push(c.to);
    }
  }
  // One origin for the whole land, so noise runs on across a border.
  const home = placed.get([...placed.keys()].sort()[0]);
  const near = [...placed.values()].filter(
    (p) =>
      p.x < map.width + PAD &&
      p.z < map.height + PAD &&
      p.x + p.map.width > -PAD &&
      p.z + p.map.height > -PAD,
  );
  return { near, all: [...placed.values()], origin: [-home.x, -home.z] };
}
const WATER = 1,
  ANKLE = 2,
  DRY = 3,
  WALL = 4,
  DECK = 5;
function survey(map, near) {
  const W = map.width + 2 * PAD,
    H = map.height + 2 * PAD,
    bytes = () => new Uint8Array(W * H);
  const kind = bytes(),
    wet = bytes(),
    trait = bytes(),
    sand = bytes(),
    shut = bytes(),
    rule = [];
  const far = (p) => p !== near[0] && !map.connections.some((c) => c.to === p.map.key);
  for (let z = 0; z < H; z++)
    for (let x = 0; x < W; x++) {
      let u = x - PAD,
        v = z - PAD;
      const k = z * W + x,
        inside = (p) => u >= p.x && v >= p.z && u < p.x + p.map.width && v < p.z + p.map.height;
      let at = near.find(inside);
      rule[k] = (at ?? owner(near, u, v)).kind;
      // Land that this map does not show from here must not lift a strip of beach out of the far sea.
      if (
        kinds[near[0].cfg?.kind]?.salt &&
        far(at ?? owner(near, u, v)) &&
        away(near[0], u, v) > 5 &&
        near[0].cfg.beyond?.(u, v) !== false
      ) {
        ((rule[k] = near[0].kind), (wet[k] = 1));
        continue;
      }
      if (!at) {
        at = owner(near, u, v);
        const open = at.cfg?.beyond?.(u - at.x, v - at.z);
        if (open !== undefined) {
          wet[k] = open ? 1 : 0;
          if (!open) kind[k] = WALL;
          continue;
        }
        // A beach or a reef at the edge of the known land ends there instead of running on for ever.
        const e = (at.edge ??= (i, j) => {
          const b = at.map.behavior(i, j);
          if (b === 0x17 || b === 0x21 || at.cfg?.sand?.(at.map)(i, j)) return true;
          for (let q = -2; q <= 2; q++)
            for (const [a, c] of [
              [i + q, j],
              [i, j + q],
            ])
              if (a >= 0 && c >= 0 && a < at.map.width && c < at.map.height && at.map.water(a, c))
                return true;
          return false;
        });
        if (
          kinds[at.cfg?.kind]?.salt &&
          away(at, u, v) > 1 &&
          e(min(at.map.width - 1, max(0, u - at.x)), min(at.map.height - 1, max(0, v - at.z)))
        ) {
          wet[k] = 1;
          continue;
        }
        ((u = min(at.x + at.map.width - 1, max(at.x, u))), (v = min(at.z + at.map.height - 1, max(at.z, v))));
      }
      const m = at.map,
        i = u - at.x,
        j = v - at.z,
        solid = m.solid(i, j),
        b = m.behavior(i, j);
      const water = (at.wet ??= at.cfg?.water?.(m) ?? m.water)(i, j);
      wet[k] = water ? 1 : 0;
      trait[k] = away(at, x - PAD, z - PAD) && diving(b) ? 0 : b;
      sand[k] = b === 0x17 || b === 0x21 || (at.sand ??= at.cfg?.sand?.(m) ?? (() => false))(i, j) ? 1 : 0;
      shut[k] = solid ? 1 : 0;
      // Rain puddles that lie in a larger pool are its shallows.
      kind[k] = water
        ? solid || bridges(b)
          ? 0
          : b === 0x16
            ? ANKLE
            : WATER
        : solid
          ? (at.firm ??= at.cfg?.firm?.(m) ?? (() => false))(i, j)
            ? DRY
            : WALL
          : bridges(b)
            ? DECK
            : b === 0x17
              ? ANKLE
              : DRY;
    }
  // A bridge has water under it where water comes up to it.
  for (let turn = 0; turn < 9; turn++)
    for (let k = W; k < W * H - W; k++)
      if (kind[k] === DECK && !wet[k] && [1, -1, W, -W].some((d) => wet[k + d])) wet[k] = 1;
  for (let k = 0; k < W * H; k++) if (kind[k] === DECK) kind[k] = wet[k] ? 0 : DRY;
  // Two or three solid tiles alone in the water are the foot of a pier, not an island.
  const done = bytes();
  for (let start = 0; start < W * H; start++)
    if (!done[start] && !wet[start]) {
      const all = [start];
      let walked = 0;
      done[start] = 1;
      for (const k of all) {
        if (!shut[k]) walked++;
        for (const d of [1, -1, W, -W])
          if (k + d >= 0 && k + d < W * H && !done[k + d] && !wet[k + d]) {
            done[k + d] = 1;
            all.push(k + d);
          }
      }
      if (!walked && all.length < 7)
        for (const k of all) if (kind[k] === DRY) ((kind[k] = WALL), (wet[k] = rule[k].salt ? 1 : 0));
    }
  const cell = (x, z) => min(H - 1, max(0, z + PAD)) * W + min(W - 1, max(0, x + PAD));
  return {
    W,
    H,
    kind,
    wet,
    sand,
    rule,
    trait: (x, z) => trait[cell(x, z)],
    at: (x, z) => kind[cell(x, z)],
    isWet: (x, z) => wet[cell(x, z)],
    isSand: (x, z) => sand[cell(x, z)],
    isShut: (x, z) => shut[cell(x, z)],
    rules: (x, z) => rule[cell(x, z)],
  };
}
const owner = (near, u, v) =>
  near.reduce((a, b) => {
    const d = away(b, u, v) - away(a, u, v);
    return d < 0 || (d === 0 && b.map.key < a.map.key) ? b : a;
  });
const away = (p, u, v) =>
  max(p.x - u, u - p.x - p.map.width + 1, 0) + max(p.z - v, v - p.z - p.map.height + 1, 0);

// Distance to the ground covered by stepping between centres of one class.
function track(is, x, z) {
  let best = 9;
  const X = floor(x),
    Z = floor(z);
  for (let j = Z - 1; j <= Z + 1; j++)
    for (let i = X - 1; i <= X + 1; i++) {
      const a = is(i, j),
        b = is(i + 1, j),
        c = is(i, j + 1),
        d = is(i + 1, j + 1);
      if (!(a || b || c || d)) continue;
      const u = x - i,
        v = z - j,
        U = min(1, max(0, u)),
        V = min(1, max(0, v));
      const to = (p, q) => {
        best = min(best, hypot(u - p, v - q));
      };
      if (a && b && c && d) {
        to(U, V);
        continue;
      }
      if (a) to(0, 0);
      if (b) to(1, 0);
      if (c) to(0, 1);
      if (d) to(1, 1);
      if (a && b) to(U, 0);
      if (c && d) to(U, 1);
      if (a && c) to(0, V);
      if (b && d) to(1, V);
    }
  return best;
}

// The same, seen from as far as four tiles.
function reach(is, x, z) {
  let best = track(is, x, z);
  if (best <= 1) return best;
  const X = round(x),
    Z = round(z);
  for (let j = Z - 4; j <= Z + 4; j++)
    for (let i = X - 4; i <= X + 4; i++) if (is(i, j)) best = min(best, hypot(x - i, z - j));
  return best;
}

export async function shoreline(cfg, map, inspect, builder, pool = false) {
  const own = kinds[cfg.kind],
    pond = !own.salt,
    { near, all, origin } = neighbours(map, inspect);
  // Beyond every map, the nearest one says whether the sea goes on.
  for (const p of near) {
    const spec =
      p.map.key === map.key ? undefined : await import(`./regions/${p.map.key}.mjs`).catch(() => ({}));
    p.cfg = !spec
      ? cfg
      : pool
        ? (spec.pools?.find((c) => c.kind === cfg.kind) ?? {
            ...cfg,
            water: () => () => false,
            beyond: undefined,
          })
        : spec.shore;
  }
  // A neighbour without a shore of its own is taken to be like this map.
  for (const p of near) p.kind = kinds[p.cfg?.kind] ?? own;
  const land = survey(map, near);
  const W = (map.width + 2 * PAD - 1) * N + 1,
    H = (map.height + 2 * PAD - 1) * N + 1;
  const X = (i) => i / N - PAD,
    Z = (j) => j / N - PAD,
    grid = () => new Float32Array(W * H);
  const each = (f) => {
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) f(k, X(i), Z(j), i, j);
  };
  function blur(a, passes) {
    const t = grid();
    for (let p = 0; p < passes; p++) {
      for (let j = 0; j < H; j++)
        for (let i = 0, k = j * W; i < W; i++, k++)
          t[k] = (a[i ? k - 1 : k] + 2 * a[k] + a[i < W - 1 ? k + 1 : k]) / 4;
      for (let j = 0; j < H; j++)
        for (let i = 0, k = j * W; i < W; i++, k++)
          a[k] = (t[j ? k - W : k] + 2 * t[k] + t[j < H - 1 ? k + W : k]) / 4;
    }
    return a;
  }
  const shoal = new Map(),
    near2 = (x, z) => {
      const i = round(x),
        j = round(z),
        key = i + 4096 * j;
      if (!shoal.has(key)) {
        let hit = false;
        for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) hit ||= land.at(i + a, j + b) === ANKLE;
        shoal.set(key, hit);
      }
      return shoal.get(key);
    };
  const passes = (tiles) => round(2 * (tiles * N) ** 2);
  const wn = (x, z, f, o) => noise((x + origin[0]) * f, (z + origin[1]) * f, o);

  // Walls belong to whichever lies nearest, so reefs stand in the sea and
  // cliffs behind a beach stand on land.
  const side = new Float32Array(land.W * land.H);
  for (let z = 0; z < land.H; z++)
    for (let x = 0; x < land.W; x++) {
      const k = z * land.W + x;
      if (land.wet[k]) side[k] = 1;
      else if (land.kind[k] !== WALL) side[k] = -1;
      else if (land.rule[k].under) side[k] = [1, -1, land.W, -land.W].some((d) => land.wet[k + d]) ? 0.6 : -1;
      else if (!land.rule[k].salt) side[k] = -1;
      else {
        let a = 0,
          w = 1e-6;
        for (let j = -3; j <= 3; j++)
          for (let i = -3; i <= 3; i++) {
            const u = x + i,
              v = z + j;
            if (u < 0 || v < 0 || u >= land.W || v >= land.H || land.kind[v * land.W + u] === WALL) continue;
            const g = Math.exp(-(i * i + j * j) / 1.6);
            const water = land.wet[v * land.W + u];
            a += g * (water ? 1 : land.kind[v * land.W + u] === DRY ? -1.7 : -1);
            w += g;
          }
        side[k] = w > 0.02 ? max(-1, min(1, (3 * a) / w)) : -1;
      }
    }
  const sideAt = (x, z) => side[min(land.H - 1, max(0, z + PAD)) * land.W + min(land.W - 1, max(0, x + PAD))];

  // ---- the outline ----
  let f = grid(); // positive in the water
  each((k, x, z) => {
    f[k] = 1.6 * sideAt(round(x), round(z));
  });
  blur(f, passes(0.55));
  const lo = grid(),
    hi = grid(),
    bar = grid();
  each((k, x, z) => {
    // Ankle-deep tiles may be under water or bare: let the tide decide.
    const rule = land.rules(round(x), round(z)),
      free = rule.wander;
    f[k] += rule.salt
      ? free * (0.62 + 0.85 * wn(x, z, 0.21, 5) + 0.3 * wn(x, z, 0.55, 8))
      : free * (0.5 * wn(x, z, 0.43, 3) + 0.22 * wn(x, z, 1.0, 8));
    bar[k] = !near2(x, z) ? 9 : reach((i, j) => land.at(i, j) === ANKLE, x, z);
    if (Math.abs(f[k]) > 3.2) {
      lo[k] = -9;
      hi[k] = 9;
      return;
    }
    lo[k] = rule.surf - track((i, j) => land.at(i, j) === WATER, x, z);
    // Rock and thicket may dip a foot in the water, a walker may not.
    hi[k] = min(
      rule.dry + track((i, j) => land.at(i, j) === DRY && !(rule.salt && land.isShut(i, j)), x, z),
      rule.salt ? 0.08 + track((i, j) => land.at(i, j) === DRY, x, z) : 9,
      rule.ankle + track((i, j) => land.at(i, j) === ANKLE, x, z),
    );
    // Solid water beside a wall is still water.
    if (rule.salt || rule.under) lo[k] = max(lo[k], 0.1 - track((i, j) => land.at(i, j) === 0, x, z));
    if (!rule.salt)
      lo[k] = max(lo[k], 0.06 - track((i, j) => land.at(i, j) === ANKLE && land.isWet(i, j), x, z));
    if (!rule.salt && !rule.under) hi[k] = min(hi[k], 0.42 + track((i, j) => land.at(i, j) === WALL, x, z));
  });
  // A pond closes before the edge of its map where no water is meant to follow.
  if (pond)
    each((k, x, z) => {
      if (cfg.beyond?.(floor(x + 0.5), -1) === false) hi[k] = min(hi[k], z + 0.44);
      if (cfg.beyond?.(floor(x + 0.5), map.height) === false) hi[k] = min(hi[k], map.height - 0.56 - z);
    });
  const hold = () => {
    for (let k = 0; k < f.length; k++) f[k] = max(lo[k], min(hi[k], f[k]));
  };
  for (let turn = 0; turn < 45; turn++) {
    hold();
    blur(f, 3);
  }

  // ---- distance ----
  function distance(f) {
    // Exact beside the outline, carried outward by sweeping, then rounded where
    // two shores face each other.
    const s = grid().fill(99),
      cross = (a, b) => a / (a - b);
    for (let j = 0; j < H - 1; j++)
      for (let i = 0; i < W - 1; i++) {
        const k = j * W + i,
          v = [f[k], f[k + 1], f[k + W + 1], f[k + W]],
          at = [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
          hit = [];
        for (let e = 0; e < 4; e++) {
          const a = v[e],
            b = v[(e + 1) % 4];
          if (a > 0 !== b > 0) {
            const t = cross(a, b),
              p = at[e],
              q = at[(e + 1) % 4];
            hit.push([i + lerp(p[0], q[0], t), j + lerp(p[1], q[1], t)]);
          }
        }
        for (let e = 0; e + 1 < hit.length; e += 2) {
          const [a, b] = [hit[e], hit[e + 1]],
            dx = b[0] - a[0],
            dy = b[1] - a[1],
            l = dx * dx + dy * dy || 1e-9;
          for (let y = max(0, j - 2); y <= min(H - 1, j + 3); y++)
            for (let x = max(0, i - 2); x <= min(W - 1, i + 3); x++) {
              const t = min(1, max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / l)),
                d = hypot(x - a[0] - t * dx, y - a[1] - t * dy) / N;
              if (d < s[y * W + x]) s[y * W + x] = d;
            }
        }
      }
    const step = 1 / N,
      fixed = s.map((v) => (v < 1.5 / N ? 1 : 0));
    for (let turn = 0; turn < 2; turn++)
      for (const [dx, dz] of [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ])
        for (let j = dz > 0 ? 0 : H - 1; j >= 0 && j < H; j += dz)
          for (let i = dx > 0 ? 0 : W - 1; i >= 0 && i < W; i += dx) {
            const k = j * W + i;
            if (fixed[k]) continue;
            const a = min(i ? s[k - 1] : 99, i < W - 1 ? s[k + 1] : 99),
              b = min(j ? s[k - W] : 99, j < H - 1 ? s[k + W] : 99);
            const d =
              Math.abs(a - b) >= step ? min(a, b) + step : (a + b + sqrt(2 * step * step - (a - b) ** 2)) / 2;
            if (d < s[k]) s[k] = d;
          }
    for (let k = 0; k < s.length; k++) s[k] = min(12, s[k]) * (f[k] > 0 ? 1 : -1);
    return s;
  }
  // Fresh water settles into round hollows. Fill what it may cover with discs,
  // the largest first and smaller ones only where a tile would stay dry, then
  // do the same for the land. So a pool of square tiles keeps no corner.
  function rounded(may, must, sizes) {
    const room = distance(may),
      full = grid().fill(-9);
    for (const r of sizes) {
      const left = grid().fill(-1);
      let any = 0;
      for (let k = 0; k < full.length; k++)
        if (r === sizes[0] || (must[k] > 0 && full[k] <= 0.02)) ((left[k] = 1), any++);
      if (!any) break;
      const near = r === sizes[0] ? undefined : distance(left),
        seat = grid();
      for (let k = 0; k < full.length; k++) seat[k] = min(room[k] - r, near ? r + near[k] : 9);
      const d = distance(seat);
      for (let k = 0; k < full.length; k++) full[k] = max(full[k], d[k] + r);
    }
    return full;
  }
  if (pond) {
    const may = grid(),
      wetTile = (i, j) => land.isWet(i, j);
    each((k, x, z) => {
      may[k] = min(hi[k], 0.86 - reach(wetTile, x, z));
    });
    const water = rounded(may, lo, [2.3, 2.0, 1.7, 1.4, 1.1, 0.8, 0.5]);
    // Bays along the sides, where there is room between the feet and the edge.
    each((k, x, z) => {
      may[k] = -max(water[k] - 0.62 * sat(1.5 * wn(x, z, 0.36, 61) + 0.12), lo[k]);
    });
    const ground = rounded(
      may,
      hi.map((v) => -v),
      [2.2, 1.8, 1.4, 1.1, 0.8, 0.5],
    );
    for (let k = 0; k < f.length; k++) f[k] = -ground[k];
    hold();
  }
  // Blurring bends the scale of the field, so measure, hold and ease again.
  for (let turn = 0; turn < 5; turn++) {
    f = distance(f);
    // Some bends that no tile asked for, as far as the corridor leaves room.
    if (turn === 2)
      each((k, x, z) => {
        const rule = land.rules(round(x), round(z));
        if (Math.abs(f[k]) < 2)
          f[k] +=
            rule.wander *
            (rule.salt
              ? 0.62 * wn(x, z, 0.27, 31) + 0.2 * wn(x, z, 0.8, 35)
              : 0.18 * wn(x, z, 0.52, 31) + 0.12 * wn(x, z, 1.15, 35));
      });
    hold();
    blur(f, turn < 4 ? 4 : 2);
  }
  const s = distance(f);
  const s1 = blur(s.slice(), passes(0.3)),
    s2 = blur(s1.slice(), passes(0.95));
  for (let k = 0; k < s.length; k++) {
    const d = Math.abs(s[k]);
    s[k] = lerp(lerp(s[k], s1[k], smooth(0.25, 1.0, d)), s2[k], smooth(1.2, 3.2, d));
  }

  blur(bar, passes(0.22));

  // ---- what each point carries ----
  const sample = (a, x, z) => {
    const i = min(W - 1.001, max(0, (x + PAD) * N)),
      j = min(H - 1.001, max(0, (z + PAD) * N)),
      I = floor(i),
      J = floor(j),
      u = i - I,
      v = j - J,
      k = J * W + I;
    return lerp(lerp(a[k], a[k + 1], u), lerp(a[k + W], a[k + W + 1], u), v);
  };
  const out = (x, z) => sample(s, x, z);
  // The spot nearest to (x, z) that lies d tiles out from the waterline.
  function hug(x, z, d = 0) {
    for (let turn = 0; turn < 6; turn++) {
      const e = 0.1,
        u = out(x + e, z) - out(x - e, z),
        v = out(x, z + e) - out(x, z - e),
        l = hypot(u, v) || 1,
        k = min(0.4, max(-0.4, d - out(x, z)));
      x += (u / l) * k;
      z += (v / l) * k;
    }
    return [x, z];
  }
  const g = grid(),
    sandHere = land.isSand,
    // Rocks on a beach stand in sand.
    sandy =
      !pond &&
      land.sand.includes(1) &&
      ((x, z) =>
        sandHere(x, z) ||
        (land.at(x, z) === WALL && [-1, 0, 1].some((j) => [-1, 0, 1].some((i) => sandHere(x + i, z + j)))));
  // Steep where cliffs and quays go down into the sea, shallow off a beach;
  // and the shafts one can dive into.
  const steep = grid(),
    shaft = grid();
  each((k, x, z) => {
    const X = round(x),
      Z = round(z);
    steep[k] = land.rules(X, Z).steep;
    shaft[k] = diving(land.trait(X, Z)) ? 1 : 0;
  });
  blur(steep, passes(1.1));
  blur(shaft, passes(1.1));
  const calm = grid();
  if (sandy) {
    each((k, x, z) => {
      calm[k] = sandHere(round(x), round(z)) ? 1 : 0;
    });
    blur(calm, passes(1.5));
  }
  if (sandy) {
    each((k, x, z) => {
      g[k] = sandy(round(x), round(z)) ? 1 : -1;
    });
    blur(g, passes(0.36));
    each((k, x, z) => {
      g[k] += 0.34 * wn(x, z, 0.9, 13) + 0.12 * wn(x, z, 2.6, 17);
    });
  } else g.fill(-1);
  // Positive where this sheet covers the ground.
  const cover = pond
    ? (x, z) => out(x, z) + 0.3
    : (x, z) => max(1.2 * sample(g, x, z) + 0.12, out(x, z) + 0.3);
  const reef = (x, z) => {
    let k = 0;
    for (let j = round(z) - 1; j <= round(z) + 1; j++)
      for (let i = round(x) - 1; i <= round(x) + 1; i++) {
        if (land.at(i, j) !== WALL) continue;
        k = max(k, bell(max(0, hypot(x - i, z - j) - 0.52) / 0.24));
      }
    // Here it breaks, there it only laps.
    return k * smooth(0.02, 0.3, out(x, z)) * sat(0.26 + 0.95 * wn(x, z, 0.8, 41));
  };
  // A river's mouth takes on the colour of the sea it joins, on both maps alike.
  const salty = grid(),
    mouth = land.rule.some((r) => r.salt !== own.salt);
  if (mouth) {
    each((k, x, z) => {
      salty[k] = land.rules(round(x), round(z)).salt ? 1 : 0;
    });
    blur(salty, passes(1.6));
  }
  const brine = (x, z) => (mouth ? sample(salty, x, z) : own.salt ? 1 : 0),
    soil = [ink(0x6a5a34), ink(0x8a7444)],
    strand = [ink(0xe2b981), ink(0xf1d5a2)];
  const k0 = cfg.depth ?? 1;
  const fresh = (d) => min(2.3, k0 * (0.05 * smooth(0, 0.1, d) + 0.24 * d + 0.12 * d * d)),
    sea = (d) => min(3.9, k0 * (0.17 * d + 0.05 * d * d));
  const deep = (x, z, d) => {
    const b = brine(x, z);
    return b <= 0 ? fresh(d) : b >= 1 ? sea(d) : lerp(fresh(d), sea(d), b);
  };
  // Ankle-deep tiles stay a bar of pale sand, however far out they lie.
  const bed = (x, z, d) => {
    if (d <= 0) return 0;
    const drop =
      (pond && !mouth ? 0 : brine(x, z)) * sample(steep, x, z) * smooth(0.3, 0.04, sample(calm, x, z));
    let free = deep(x, z, d) * (1 + 0.25 * wn(x, z, 0.33, 9) * smooth(0.5, 2.5, d));
    if (drop > 0) free = lerp(free, min(3.9, 0.22 + 0.62 * d + 0.12 * d * d), drop);
    const b = sample(bar, x, z),
      hole = sample(shaft, x, z);
    // Off the bar it falls away over three tiles, never in one step.
    const w =
      b >= 3.4
        ? free
        : lerp(
            min(
              free,
              (pond ? 0.24 * smooth(0, 0.35, d) : 0.09) + 0.012 * min(d, 3) + 0.3 * max(0, b - 0.12) ** 1.4,
            ),
            free,
            smooth(0.6, 3.4, b),
          );
    return hole > 0.02 ? lerp(w, 7, smooth(0.25, 0.85, hole + 0.4 * wn(x, z, 0.36, 27)) * 0.98) : w;
  };
  // A river runs along its banks, downhill.
  const down = cfg.kind === "river" ? (cfg.flow ?? [0, 1]) : undefined,
    run = [grid(), grid()];
  if (down) {
    each((k, x, z, i, j) => {
      const l = i ? k - 1 : k,
        r = i < W - 1 ? k + 1 : k,
        t = j ? k - W : k,
        b = j < H - 1 ? k + W : k;
      let u = (-(s2[b] - s2[t]) * N) / 2,
        v = ((s2[r] - s2[l]) * N) / 2;
      const way = u * down[0] + v * down[1] < 0 ? -1 : 1;
      run[0][k] = way * u + 0.35 * down[0];
      run[1][k] = way * v + 0.35 * down[1];
    });
    for (const a of run) blur(a, passes(0.8));
  }
  const height = (d) =>
    d >= 0 ? waterline : d < -1.3 ? 0.012 : lerp(0.012, waterline, ((d + 1.3) / 1.3) ** 1.5);
  // Where the wind draws no ripples: round houses and things, and along the ways
  // between doors, the pier and the exits.
  const trod = grid();
  if (!pond) {
    const w = map.width,
      h = map.height,
      way = new Set(),
      open = (x, z) => x >= 0 && z >= 0 && x < w && z < h && !map.solid(x, z) && !land.isWet(x, z);
    const stops = map.warps.map((p) => [p.x, p.z + 1]),
      middle = (list) => list.length && stops.push(list[list.length >> 1]);
    for (const { direction: d } of map.connections) {
      const row = [];
      if (d < 3)
        for (let x = 0; x < w; x++) {
          const z = d === 2 ? 0 : h - 1;
          if (open(x, z)) row.push([x, z]);
        }
      if (d > 2 && d < 5)
        for (let z = 0; z < h; z++) {
          const x = d === 3 ? 0 : w - 1;
          if (open(x, z)) row.push([x, z]);
        }
      middle(row);
    }
    const deck = [];
    for (let z = 0; z < h; z++)
      for (let x = 0; x < w; x++) if (open(x, z) && land.at(x, z) === DECK) deck.push([x, z]);
    middle(deck);
    const goals = stops.filter(([x, z]) => open(x, z));
    if (goals.length > 1) {
      const from = new Map([[goals[0].join(), null]]),
        queue = [goals[0]];
      for (const [x, z] of queue)
        for (const [a, b] of [
          [x + 1, z],
          [x - 1, z],
          [x, z + 1],
          [x, z - 1],
        ])
          if (open(a, b) && !from.has(a + "," + b)) {
            from.set(a + "," + b, x + "," + z);
            queue.push([a, b]);
          }
      for (const g of goals) for (let k = g.join(); k; k = from.get(k)) way.add(k);
    }
    // The joining map knows nothing of these ways, so they fade towards it.
    each((k, x, z) => {
      const X = round(x),
        Z = round(z),
        rim = min(x + 0.5, z + 0.5, w - 0.5 - x, h - 0.5 - z);
      trod[k] =
        land.at(X, Z) === WALL && !land.isWet(X, Z) ? 1 : way.has(X + "," + Z) ? smooth(0.3, 3, rim) : 0;
    });
    blur(trod, passes(0.75));
  }
  function vertex(x, z, own = true) {
    const d = out(x, z),
      e = 1 / N,
      gx = (out(x + e, z) - out(x - e, z)) / (2 * e),
      gz = (out(x, z + e) - out(x, z - e)) / (2 * e);
    // Under a neighbour's own ground, stay just below it.
    const beyond = own ? 0 : max(-0.5 - x, x - map.width + 0.5, -0.5 - z, z - map.height + 0.5, 0);
    const salt = brine(x, z),
      c = mix(
        mix(soil[0], strand[0], salt),
        mix(soil[1], strand[1], salt),
        min(1, max(0, 0.55 + 0.7 * fbm((x + origin[0]) * 0.55, (z + origin[1]) * 0.8, 21, 3))),
      );
    let lean = [gx, gz];
    if (pond) {
      const a = sample(run[0], x, z),
        b = sample(run[1], x, z),
        l = hypot(a, b),
        v = down && l > 0.01 ? smooth(0, 0.7, d) / max(l, 0.3) : 0;
      lean = [a * v, b * v];
    } else {
      const k = 1 - 0.8 * sample(steep, x, z) * smooth(0.3, 0.04, sample(calm, x, z));
      lean = [gx * k, gz * k];
    }
    const e2 = 1 / sqrt(1 + lean[0] ** 2 + lean[1] ** 2);
    return [
      x,
      height(d) - 0.022 * smooth(0, 0.4, beyond),
      z,
      lean[0] * e2,
      e2,
      lean[1] * e2,
      c[0],
      c[1],
      c[2],
      d,
      bed(x, z, d),
      0,
      pond
        ? 0.5 * reef(x, z)
        : d < -0.8
          ? min(1, 1.7 * sample(trod, x, z))
          : max(reef(x, z), cfg.froth?.(x, z) ?? 0),
      cover(x, z),
    ];
  }
  const joined = near.filter((p) => p.map.key === map.key || map.connections.some((c) => c.to === p.map.key));
  const mine = (x, z) => owner(joined, round(x), round(z)).map.key === map.key;
  // At a corner two maps that do not join both draw the sea. The farther one stays below.
  const first = (x, z) => owner(near, round(x), round(z)).map.key === map.key;
  const blend = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const x0 = -13,
    x1 = map.width + 12,
    z0 = -13,
    z1 = map.height + 12,
    level = new Map(),
    id = (x, z) => x + 4096 * z;
  for (let z = z0; z <= z1; z++)
    for (let x = x0; x <= x1; x++) {
      let least = 99,
        top = -99,
        low = 99,
        hiS = -99;
      for (let j = 0; j <= 4; j++)
        for (let i = 0; i <= 4; i++) {
          const u = x - 0.5 + i / 4,
            v = z - 0.5 + j / 4,
            d = out(u, v),
            c = cover(u, v);
          least = min(least, Math.abs(d));
          hiS = max(hiS, d);
          top = max(top, c);
          low = min(low, c);
        }
      if (top <= 0) continue;
      // Small triangles only where the outline or the edge of the sand runs.
      const rocky =
        own.salt &&
        hiS > 0.02 &&
        [-1, 0, 1].some((j) => [-1, 0, 1].some((i) => land.at(x + i, z + j) === WALL));
      level.set(
        id(x, z),
        rocky && least >= 0.45
          ? 4
          : least < 0.45 || (low <= 0.1 && hiS < 0.4)
            ? 8
            : least < 1.5 || low <= 0.1
              ? 4
              : least < 3.6 || (sample(shaft, x - 0.5, z) + sample(shaft, x + 0.5, z)) % 2 > 0.02
                ? 2
                : 1,
      );
    }
  const stats = { triangles: 0, vertices: 0 };
  function draw() {
    for (const [key, n] of level) {
      const z = Math.floor((key + 2048) / 4096),
        x = key - 4096 * z;
      // The map that lies nearest draws the sea beyond the borders. Until a
      // neighbour has a shore of its own, run on underneath it.
      const own = mine(x, z),
        above = own && first(x, z),
        vertexAt = (u, v) => vertex(u, v, above);
      if (!own && !joined.some((p) => p.map.key !== map.key && away(p, x, z) === 0 && !p.cfg)) continue;
      const b = builder.batch(x, z, pond ? POND : SEA),
        rows = [];
      const l = level.get(id(x - 1, z)) ?? n,
        r = level.get(id(x + 1, z)) ?? n,
        t = level.get(id(x, z - 1)) ?? n,
        d = level.get(id(x, z + 1)) ?? n;
      const along = (i, m, at) => {
        const w = (i * m) / n,
          a = floor(w);
        return w === a ? at(w / m) : blend(at(a / m), at((a + 1) / m), w - a);
      };
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const u = x - 0.5 + i / n,
            v = z - 0.5 + j / n;
          // A finer tile takes its edge from the coarser one, so no gap opens.
          rows.push(
            i === 0 && l < n
              ? along(j, l, (q) => vertexAt(u, z - 0.5 + q))
              : i === n && r < n
                ? along(j, r, (q) => vertexAt(u, z - 0.5 + q))
                : j === 0 && t < n
                  ? along(i, t, (q) => vertexAt(x - 0.5 + q, v))
                  : j === n && d < n
                    ? along(i, d, (q) => vertexAt(x - 0.5 + q, v))
                    : vertexAt(u, v),
          );
        }
      // Two maps' sheets overlap by a hair where they join, so no crack opens.
      if (own)
        for (const [dx, dz] of [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ])
          if (!mine(x + dx, z + dz))
            for (let q = 0; q <= n; q++) {
              const V = rows[dx ? q * (n + 1) + (dx > 0 ? n : 0) : (dz > 0 ? n : 0) * (n + 1) + q];
              V[0] += 0.03 * dx;
              V[2] += 0.03 * dz;
              V[1] -= 0.001;
            }
      const place = new Map(),
        lap = (b.lap ??= []);
      const push = (name, v) => {
        if (!place.has(name)) {
          place.set(name, b.count);
          b.points.push(...v.slice(0, 12));
          lap.push(v[12]);
          stats.vertices++;
        }
        return place.get(name);
      };
      const tri = (p, q, o) => {
        const poly = [];
        for (const [a, e] of [
          [p, q],
          [q, o],
          [o, p],
        ]) {
          const A = rows[a],
            B = rows[e];
          if (A[13] > 0) poly.push(push(a, A));
          if (A[13] > 0 !== B[13] > 0) {
            const [y, w] = a < e ? [a, e] : [e, a];
            poly.push(push(y + "/" + w, blend(rows[y], rows[w], rows[y][13] / (rows[y][13] - rows[w][13]))));
          }
        }
        for (let i = 2; i < poly.length; i++) {
          b.indices.push(poly[0], poly[i - 1], poly[i]);
          stats.triangles++;
        }
      };
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const a = j * (n + 1) + i;
          if ((i + j) % 2) {
            tri(a, a + n + 1, a + 1);
            tri(a + 1, a + n + 1, a + n + 2);
          } else {
            tri(a, a + n + 1, a + n + 2);
            tri(a, a + n + 2, a + 1);
          }
        }
    }
    // Behind a map that ends in open water there is open water too, whatever lies on its beaches.
    const open = (p) => {
      let n = 0;
      for (let i = 0; i < p.map.width; i++) if (p.map.water(i, 0)) n++;
      return n > 0.6 * p.map.width;
    };
    const past = new Set(near.filter((p) => p.map.key !== map.key && p.z <= -14 && open(p)));
    if (!pond)
      for (let z = -13.5; z > -55; z -= 5)
        for (let x = -13.5; x < map.width + 12.5; x += 5) {
          const b = builder.batch(x + 2, z - 3, SEA),
            k = b.count,
            lap = (b.lap ??= []);
          // Farther out the sea spreads behind the land, as far as one can see past it.
          if (
            cfg.beyond?.(x + 2 + max(0, -z - 13), z - 3) === false ||
            all.some(
              (p) =>
                p.map.key !== map.key &&
                away(p, x + 2, z - 3) <= (joined.includes(p) ? (mine(x + 2, z - 3) ? 0 : 12) : 0),
            )
          )
            continue;
          for (const [u, v] of [
            [0, -5],
            [5, -5],
            [0, 0],
            [5, 0],
          ]) {
            const V = vertex(min(x + u, map.width + 12.5), max(z + v, -13.49));
            if ([...past].some((p) => away(p, round(min(x + u, map.width + 12)), -14) === 0))
              ((V[9] = 5), (V[10] = 3.4), (V[13] = 1), (V[1] = waterline));
            if (V[9] > 0 && (v || z < -14)) ((V[9] = max(V[9], 5)), (V[10] = max(V[10], 3.4)));
            V[2] = z + v + (v ? 0 : 0.4);
            V[1] = V[13] <= 0 ? -0.2 : V[1] - (v ? 0 : 0.006);
            b.points.push(...V.slice(0, 12));
            lap.push(0);
          }
          b.indices.push(k, k + 2, k + 3, k, k + 3, k + 1);
          stats.triangles += 2;
          stats.vertices += 4;
        }
    bank();
    rubble();
    if (!pond) finds();
    pour(builder, rocks);
    pour(builder, props);
    pour(builder, leaves);
    proof();
    console.log(
      "  shore",
      stats.triangles,
      "triangles",
      stats.vertices,
      "vertices",
      round((stats.triangles * 12 + stats.vertices * 20) / 1024),
      "KiB",
    );
  }
  // ---- stones, turf and what the tide leaves ----
  const rand = dice(0x5e4 + map.number * 977 + map.group),
    rocks = [],
    props = [];
  const place = (list, material, make) => {
    const b = new Batch(material);
    make(b);
    list.push(b);
  };
  // A weathered block, h high and r wide, in tiles. `cap` lays turf on its head.
  // Big ones get broken stone and tufts of grass at the foot when all is placed.
  const feet = [],
    tone = ink(0xb7a394),
    green = ink(0x86b93c),
    clay = ink(0xd3a77c),
    leaves = [];
  // The middle of a tile where someone walks or swims stays free: a rock too
  // close to it moves aside, and shrinks if it still reaches over.
  function clear(x, z, r) {
    for (let turn = 0; turn < 2; turn++)
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const u = round(x) + i,
            v = round(z) + j,
            d = hypot(x - u, z - v),
            at = land.at(u, v),
            want = min(0.68, 0.98 * r);
          if (d >= want || at === WALL || at === 0) continue;
          const a = d > 0.05 ? Math.atan2(z - v, x - u) : 0.8 + 1.57 * ((u * 7 + v * 13) & 3),
            go = min(want - d, 0.5);
          x += cos(a) * go;
          z += sin(a) * go;
          if (d + go < 0.98 * r) r = max(0.45 * r, (d + go) / 0.98);
        }
    return [x, z, r];
  }
  function rock({ x, z, h, r, warm = 0, cap = 0, y = 0, level }) {
    if (r > 0.2 && y < 0.4) {
      const was = r;
      [x, z, r] = clear(x, z, r);
      h *= 0.4 + (0.6 * r) / was;
    }
    const big = r > 0.3,
      broad = 1 + 0.12 * max(0, h - 1.2);
    place(rocks, ROCK, (b) => {
      boulder(
        b,
        big
          ? {
              at: [x, y - 0.05, z],
              size: [r * broad * rand(1.04, 1.28), h * rand(0.66, 0.8), r * broad * rand(0.98, 1.2)],
              yaw: rand(0, tau),
              seed: floor(rand(1, 1e6)),
              level: level ?? (r > 0.8 ? 3 : 2),
              sink: 0.3,
              hue: rand(-0.05, 0.15),
            }
          : {
              at: [x, y - 0.06, z],
              size: [r * rand(0.95, 1.25), h * rand(0.6, 0.85), r * rand(0.85, 1.1)],
              yaw: rand(0, tau),
              seed: floor(rand(1, 1e6)),
              level: level ?? (r < 0.09 ? 0 : 1),
              hue: rand(-0.15, 0.2),
            },
      );
      const crown = [];
      for (const v of b.points) {
        v.c = mix(v.c, tone, big ? 0.3 : 0.5);
        if (warm > 0) v.c = mix(v.c, clay, warm);
        if (cap)
          v.c = mix(
            v.c,
            tint(green, 0.8 + 0.5 * noise(v.p[0] * 3, v.p[2] * 3, 9)),
            0.92 * cap * smooth(0.42, 0.72, v.n[1] + 0.3 * noise(v.p[0] * 4, v.p[2] * 4, 6)),
          );
        if (v.n[1] > 0.7 && v.p[1] > 0.25) crown.push(v.p);
      }
      if (cap > 0.5 && crown.length && big && y < 0.5)
        place(leaves, LEAF, (l) => {
          for (let i = 0; i < 2; i++) {
            const p = rand.pick(crown);
            marram(l, rand, [p[0], p[1] - 0.02, p[2]], rand(0.28, 0.5));
          }
        });
    });
    if (big && y < 0.5) feet.push([x, z, r * broad]);
  }
  // A sea stack: one tall block and a smaller one or two leaning on it.
  function stack({ x, z, h, r, warm = 0.3, cap = 0 }) {
    rock({ x, z, h, r, warm, cap });
    const a = rand(0.1, 3.0),
      n = r > 0.5 ? 1 + floor(rand(0, 2)) : rand() < 0.5 ? 1 : 0;
    for (let i = 0; i < n; i++) {
      const b = a + i * rand(1.4, 2.6);
      rock({
        x: x + cos(b) * r * 0.95,
        z: z + sin(b) * r * 0.9,
        h: h * rand(0.35, 0.7),
        r: r * rand(0.36, 0.55),
        warm,
      });
    }
  }
  function rubble() {
    const blocked = (x, z) => land.at(round(x), round(z)) === WALL,
      ground = (x, z) => height(out(x, z));
    for (const [x, z, r] of feet) {
      const n = floor(rand(2, 7));
      for (let i = 0; i < n; i++) {
        const a = rand(0, tau),
          q = r * rand(0.95, 1.25),
          u = x + cos(a) * q,
          v = z + sin(a) * q,
          size = 0.05 + 0.2 * rand() ** 2.4;
        if (
          land.at(round(u), round(v)) === WALL &&
          land.at(round(x + cos(a) * (q + 0.25)), round(z + sin(a) * (q + 0.25))) === WALL
        )
          continue;
        // Never where someone walks or swims.
        if (!blocked(u, v) && hypot(u - round(u), v - round(v)) < 0.36 + size) continue;
        rock({ x: u, z: v, h: size * rand(0.8, 1.4), r: size, y: ground(u, v) + 0.02 });
      }
      if (rand() < 0.55) {
        const a = rand(0, tau),
          u = x + cos(a) * r * 1.12,
          v = z + sin(a) * r * 1.12;
        if (sample(g, u, v) > 0.2 && out(u, v) < -1 && !blocked(u + cos(a) * 0.2, v + sin(a) * 0.2))
          place(leaves, LEAF, (l) => {
            for (let i = 0; i < 3; i++)
              marram(l, rand, [u + rand(-0.12, 0.12), ground(u, v), v + rand(-0.12, 0.12)], rand(0.45, 0.85));
          });
      }
    }
    feet.length = 0;
  }
  // The outline as closed runs of evenly spaced points.
  function outline(value) {
    const link = new Map(),
      key = (p) => round(p[0] * 4096) + "," + round(p[1] * 4096),
      ends = [];
    for (let j = 0; j < H - 1; j++)
      for (let i = 0; i < W - 1; i++) {
        const k = j * W + i,
          v = [s[k] - value, s[k + 1] - value, s[k + W + 1] - value, s[k + W] - value],
          at = [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
          hit = [];
        if (v[0] > 0 === v[1] > 0 && v[1] > 0 === v[2] > 0 && v[2] > 0 === v[3] > 0) continue;
        for (let e = 0; e < 4; e++) {
          const a = v[e],
            b = v[(e + 1) % 4];
          if (a > 0 === b > 0) continue;
          const p = at[e],
            q = at[(e + 1) % 4],
            t = a / (a - b);
          hit.push({ p: [X(i) + lerp(p[0], q[0], t) / N, Z(j) + lerp(p[1], q[1], t) / N], out: b > 0 });
        }
        // Water stays on the left of every run.
        for (let e = 0; e + 1 < hit.length; e += 2) {
          const [a, b] = hit[e].out ? [hit[e + 1], hit[e]] : [hit[e], hit[e + 1]];
          link.set(key(a.p), [a.p, b.p]);
          ends.push(a.p);
        }
      }
    const runs = [],
      used = new Set(),
      heads = new Set([...link.values()].map(([, b]) => key(b)));
    for (const start of [...ends.filter((p) => !heads.has(key(p))), ...ends]) {
      let k = key(start);
      if (used.has(k)) continue;
      const run = [start];
      while (link.has(k) && !used.has(k)) {
        used.add(k);
        const p = link.get(k)[1];
        run.push(p);
        k = key(p);
      }
      const even = [run[0]];
      let left = 0;
      for (let i = 1; i < run.length; i++) {
        const [a, b] = [run[i - 1], run[i]],
          l = hypot(b[0] - a[0], b[1] - a[1]);
        let d = 0.1 - left;
        for (; d < l; d += 0.1) even.push([lerp(a[0], b[0], d / l), lerp(a[1], b[1], d / l)]);
        left = l - (d - 0.1);
      }
      const closed = key(run[0]) === key(run.at(-1));
      for (let turn = 0; turn < 3; turn++) {
        const old = even.map((p) => [...p]),
          n = even.length;
        for (let i = closed ? 0 : 1; i < n - (closed ? 0 : 1); i++)
          for (let a = 0; a < 2; a++)
            even[i][a] = (old[(i + n - 1) % n][a] + 2 * old[i][a] + old[(i + 1) % n][a]) / 4;
      }
      if (even.length > 3) runs.push({ points: even, closed });
    }
    return runs;
  }
  const meadow = (x, z) => {
    const wash = 0.5 + 0.34 * cos(x * 2.34 + z * 1.97) * sin(z * 2.5 - x) + 0.13 * sin(x * 7.6 + z * 8.12);
    return tint(
      mix(mix(ink(0x8fc752), ink(0xb0d751), wash), ink(0x6ba750), 0.25 - 0.19 * cos(z * 1.25 - x * 0.8)),
      0.93 + 0.17 * wash,
    );
  };
  // A bank: bitten soil under a thick lip of turf, with stones at its foot.
  function bank() {
    const banked = cfg.bank?.(map);
    const soils = [ink(0x4a3424), ink(0x7d5535), ink(0xa8764a)];
    for (const { points, closed } of outline(0.02).flatMap(({ points, closed }) => {
      const dry = (x, z) => {
          let n = 0;
          for (let j = -2; j <= 2; j++)
            for (let i = -2; i <= 2; i++) if (land.at(round(x) + i, round(z) + j) === DRY) n++;
          return n > 4;
        },
        // No turf where a wall, a quay or a deck meets the water.
        built = (x, z) => {
          const X = round(x),
            Z = round(z);
          if (!land.rules(X, Z).under) return false;
          const e = 0.12,
            d = out(x, z),
            u = out(x + e, z) - d,
            v = out(x, z + e) - d,
            l = hypot(u, v) || 1;
          if (bridges(land.trait(X, Z))) return true;
          for (const q of [-0.4, 0, 0.35, 0.7, 1.05]) {
            const i = round(x - (u / l) * q),
              j = round(z - (v / l) * q);
            if (land.at(i, j) === WALL || bridges(land.trait(i, j))) return true;
          }
          return false;
        },
        turf = ([x, z]) =>
          (pond || (sample(g, x, z) < 0.05 && dry(x, z))) &&
          !built(x, z) &&
          (banked?.(x, z) ?? true) &&
          x > -0.55 &&
          z > -0.55 &&
          x < map.width - 0.45 &&
          z < map.height - 0.45,
        runs = [];
      if (points.every(turf)) return [{ points, closed }];
      for (const p of points)
        if (!turf(p)) runs.push([]);
        else (runs.at(-1) ?? (runs.push([]), runs[0])).push(p);
      return runs.filter((r) => r.length > (pond ? 4 : 16)).map((points) => ({ points, closed: false }));
    })) {
      const n = points.length,
        rows = points.map((p, i) => {
          const a = points[closed ? (i + n - 1) % n : max(0, i - 1)],
            b = points[closed ? (i + 1) % n : min(n - 1, i + 1)],
            l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
          const nx = (b[1] - a[1]) / l,
            nz = -(b[0] - a[0]) / l,
            sign = out(p[0] + nx * 0.1, p[1] + nz * 0.1) > out(p[0], p[1]) ? 1 : -1;
          return { p, n: [nx * sign, nz * sign] };
        });
      const flip =
        rows[1] &&
        (rows[1].p[0] - rows[0].p[0]) * rows[0].n[1] - (rows[1].p[1] - rows[0].p[1]) * rows[0].n[0] < 0;
      // The lip sinks where someone walks along it, or it would hide the shoes.
      const tread = (x, z, y) =>
        y > 0.01
          ? lerp(
              0.01,
              y,
              smooth(
                0.1,
                0.34,
                track((i, j) => land.at(i, j) === DRY, x, z),
              ),
            )
          : y;
      const strip = (material, from, profile) => {
        for (let start = 0; start < n - (closed ? 0 : 1); start += 24) {
          const b = new Batch(material),
            stop = min(start + 24, closed ? n : n - 1);
          const grid = [];
          for (let i = start; i <= stop; i++) {
            const { p, n: m } = rows[i % n];
            grid.push(
              profile(p, m).map(([d, y, c]) => {
                const u = p[0] + m[0] * d,
                  v = p[1] + m[1] * d;
                return { p: [u, min(cfg.lip ?? 1, tread(u, v, y)), v], c, tree: 255 };
              }),
            );
          }
          b.sheet(grid, { flip });
          from.push(b);
        }
      };
      // On some stretches the bank is cut and overhangs, on others it has
      // slumped into a muddy apron, and everything passes slowly between the two.
      const slump = (x, z) =>
        sample(bar, x, z) < 1
          ? 1
          : smooth(
              0.02,
              0.42,
              noise((x + origin[0]) * 0.47, (z + origin[1]) * 0.47, 52) +
                0.18 * noise((x + origin[0]) * 1.9, (z + origin[1]) * 1.9, 53),
            );
      const both = (a, b, k) =>
        a.map(([d, y, c], i) => [lerp(d, b[i][0], k), lerp(y, b[i][1], k), mix(c, b[i][2], k)]);
      strip(ROCK, rocks, ([x, z]) => {
        const w = noise((x + origin[0]) * 2.7, (z + origin[1]) * 2.7, 4),
          v = noise((x + origin[0]) * 7.1, (z + origin[1]) * 7.1, 5),
          c = (k) => tint(mix(mix(soils[0], soils[1], k), soils[2], max(0, k - 0.6) * (1 + w)), 1 + 0.25 * v);
        return both(
          [
            [0.1 + 0.05 * w, -0.12, c(0.05)],
            [0.05 + 0.05 * w, -0.06, c(0.25)],
            [0.01 + 0.04 * w, -0.02, c(0.6)],
            [-0.02 + 0.03 * w, 0.03, c(0.9)],
            [-0.035, 0.085, c(0.7)],
          ],
          [
            [0.17 + 0.05 * w, -0.085, c(0.3)],
            [0.05 + 0.05 * w, -0.036, c(0.55)],
            [-0.06 + 0.05 * w, -0.006, c(0.8)],
            [-0.17 + 0.07 * w, 0.03, c(1)],
            [-0.33 + 0.07 * v, 0.046, c(1.1)],
          ],
          slump(x, z),
        );
      });
      strip(1, props, ([x, z]) => {
        const lift = 0.115 + 0.035 * noise((x + origin[0]) * 1.3, (z + origin[1]) * 1.3, 2),
          hang = 0.03 + 0.045 * noise((x + origin[0]) * 3.1, (z + origin[1]) * 3.1, 6),
          v =
            0.09 * noise((x + origin[0]) * 4.1, (z + origin[1]) * 4.1, 7) +
            0.05 * noise((x + origin[0]) * 9, (z + origin[1]) * 9, 8),
          c = meadow(x, z),
          low = sample(bar, x, z) < 1 ? -0.02 + 0.5 * v : -0.24 + v;
        return both(
          [
            [-0.04, 0.07, tint(c, 0.3)],
            [hang, lift - 0.045, tint(c, 0.55)],
            [hang + 0.005, lift - 0.015, tint(c, 0.92)],
            [hang - 0.035, lift, tint(c, 1.08)],
            [-0.12, lift * 0.82, c],
            [-0.23, lift * 0.3, c],
            [-0.42, -0.012, c],
          ],
          [
            [low - 0.03, 0.03, tint(c, 0.4)],
            [low, 0.042, tint(c, 0.6)],
            [low - 0.005, 0.055, tint(c, 0.85)],
            [low - 0.04, 0.062, c],
            [low - 0.09, 0.055, c],
            [low - 0.16, 0.03, c],
            [-0.52, -0.012, c],
          ],
          slump(x, z),
        );
      });
      for (let i = 0; i < n; i++) {
        const {
            p: [x, z],
            n: [nx, nz],
          } = rows[i],
          soft = slump(x, z);
        if (x < -0.5 || z < -0.5 || x > map.width - 0.5 || z > map.height - 0.5) continue;
        // Grass leans out over the edge, longest where the lip overhangs.
        const b = new Batch(6),
          thick = 0.5 + noise((x + origin[0]) * 1.7, (z + origin[1]) * 1.7, 12);
        for (let k = 0; k < 4 + 7 * thick; k++) {
          const d = rand(-0.36, 0.06) - 0.24 * soft,
            u = x + nx * d - nz * rand(-0.06, 0.06),
            v = z + nz * d + nx * rand(-0.06, 0.06),
            h = rand(0.07, 0.15) + (d > -0.1 ? 0.1 * thick * (1 - soft) : 0),
            c = meadow(u, v),
            y = lerp(d > -0.12 ? 0.105 : d > -0.22 ? 0.05 : 0.02, 0.035, soft),
            turn = rand(0, tau);
          for (let f = 0; f < 3; f++) {
            const a = turn + 2.1 * f,
              w = 0.016,
              at = b.count,
              up = [nx * 0.2, 0.96, nz * 0.2],
              over = d > -0.1 ? 0.75 : 0.35;
            b.point([u - sin(a) * w, y - 0.02, v + cos(a) * w], up, tint(c, 0.5));
            b.point([u + sin(a) * w, y - 0.02, v - cos(a) * w], up, tint(c, 0.5));
            b.point(
              [
                u + cos(a) * h * 0.5 + nx * h * over,
                y + h * (1.15 - 0.6 * over),
                v + sin(a) * h * 0.5 + nz * h * over,
              ],
              up,
              tint(c, rand(0.95, 1.4)),
            );
            b.indices.push(at, at + 1, at + 2);
          }
        }
        props.push(b);
        // Stones keep company: many here, none for a long way there.
        const crowd = noise((x + origin[0]) * 0.55, (z + origin[1]) * 0.55, 40);
        if (rand() < 0.008 + 0.75 * max(0, crowd - 0.22)) {
          const m = rand() < 0.3 ? 3 : 1;
          for (let k = 0; k < m; k++) {
            const r = k ? rand(0.03, 0.07) : 0.045 + 0.17 * rand() ** 2.2,
              d = rand(-0.1, 0.22) + k * 0.08,
              t = k * rand(-0.2, 0.2);
            rock({
              x: x + nx * d - nz * t,
              z: z + nz * d + nx * t,
              h: r * rand(0.9, 1.4) + 0.05,
              r,
              y: -0.03,
              cap: r > 0.12 && rand() < 0.4 ? 0.8 : 0,
            });
          }
        }
      }
    }
  }
  // Small things settle where the highest wave turned.
  function finds() {
    const greys = [ink(0xa99a92), ink(0xc9b79c), ink(0x8b8087), ink(0xe0d2ba), ink(0xb98a6e)],
      shells = [ink(0xf3d9bd), ink(0xe9a489), ink(0xf7efe0), ink(0xcf8f86)];
    const y = (x, z) => height(out(x, z)),
      free = (x, z) => {
        const k = land.at(round(x), round(z));
        return (k === ANKLE || k === DRY) && sample(g, x, z) > 0.3;
      };
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        if (land.at(x, z) !== ANKLE && land.at(x, z) !== DRY) continue;
        const cx = x + rand(-0.5, 0.5),
          cz = z + rand(-0.5, 0.5),
          d = out(cx, cz),
          tide = bell((d + 0.85) / 0.4);
        if (sample(g, cx, cz) < 0.3 || d > -0.4 || rand() > 0.1 + 0.8 * tide) continue;
        place(props, PROP, (b) => {
          const n = floor(rand(3, 9)),
            e = 0.06,
            gx = out(cx + e, cz) - d,
            gz = out(cx, cz + e) - d,
            l = hypot(gx, gz) || 1;
          for (let i = 0; i < n; i++) {
            const a = rand(-0.5, 0.5),
              c = rand(-0.14, 0.14),
              u = cx - (gz / l) * a + (gx / l) * c,
              v = cz + (gx / l) * a + (gz / l) * c,
              q = rand();
            if (!free(u, v) || out(u, v) > -0.35) continue;
            if (q < 0.2) scallop(b, rand, [u, y(u, v), v], rand(0.03, 0.06), rand.pick(shells));
            else if (q < 0.32 && tide > 0.5)
              wrack(b, rand, y, [u, v], Math.atan2(gx, -gz) + rand(-0.4, 0.4), rand(0.2, 0.5));
            else pebble(b, rand, [u, y(u, v), v], rand(0.014, 0.036), rand.pick(greys));
          }
          if (rand() < 0.05 && free(cx, cz)) starfish(b, rand, [cx, y(cx, cz), cz], 0.1, ink(0xe8764a));
          if (rand() < 0.035 && tide > 0.3 && free(cx, cz))
            driftwood(b, rand, y, [cx, cz], rand(0, 3), rand(0.7, 1.1), 0.05, 1);
        });
      }
  }

  // How near the outline comes to anyone's feet, along every step they can take.
  function proof() {
    const worst = { walk: -99, ankle: 0, surf: 99, where: {} },
      note = (k, v, x, z) => {
        worst[k] = v;
        worst.where[k] = [x, z];
      };
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++)
        for (const [dx, dz] of [
          [0, 0],
          [1, 0],
          [0, 1],
        ]) {
          const a = land.at(x, z);
          if (land.at(x + dx, z + dz) !== a) continue;
          for (let t = 0; t <= 1; t += 0.125) {
            const d = out(x + dx * t, z + dz * t);
            if (a === WATER && d < worst.surf) note("surf", d, x, z);
            else if (a === DRY && d > worst.walk) note("walk", d, x, z);
            else if (a === ANKLE) {
              const w = bed(x + dx * t, z + dz * t, d);
              if (w > worst.ankle) note("ankle", w, x, z);
            }
          }
        }
    console.log(
      "  outline: nearest dry step",
      (-worst.walk).toFixed(2),
      "inland, nearest surf step",
      worst.surf.toFixed(2),
      "out, deepest water on an ankle tile",
      worst.ankle.toFixed(2),
      JSON.stringify(worst.where),
    );
    return worst;
  }
  const covered = (x, z, test) => {
    for (let j = 0; j <= 4; j++)
      for (let i = 0; i <= 4; i++) if (!test(x - 0.5 + i / 4, z - 0.5 + j / 4)) return false;
    return true;
  };
  const ground = {
    // The land beyond the map sinks wherever this sheet goes on out there.
    afloat: (x, z) => (covered(round(x), round(z), (u, v) => cover(u, v) < 0) ? undefined : true),
    // Turf may stand on a bank; sand always runs down into the water.
    wet: (x, z) => covered(x, z, (u, v) => out(u, v) > 0.03 || sample(g, u, v) > 0.12),
    bank: (u, v) => {
      const beach = sample(g, u, v),
        d = out(u, v),
        c = beach > 0.12 ? max(1.2 * beach - 0.4, d + 0.7) : d + 0.12;
      return c > 0 ? -max(0.05 * smooth(0, 0.06, c), min(0.4, 0.9 * c)) : 0;
    },
  };
  // Take the map's own flat water, foam strokes and beach away wherever this
  // sheet lies, and give the ground beside a bank the colour of the meadow.
  // Whatever rises above the water (piers, rocks, boats, falls) is left alone.
  function trim(b) {
    if (cfg.trim === false || !(b.material < 2) || b.tex) return;
    // Bare ground that slopes into water, not paving behind a wall or a deck.
    const turfy = (x, z) => {
      const X = round(x),
        Z = round(z);
      if (land.at(X, Z) !== DRY || bridges(land.trait(X, Z))) return false;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (land.isWet(X + i, Z + j)) return true;
      return false;
    };
    const p = b.points,
      keep = [],
      low = (i) => p[12 * i + 1] < 0.055;
    const falls = (x, z) => [-1, 0, 1].some((j) => land.trait(x, z + j) === 0x13);
    // Towels and planks lie on the sand; only the sand itself is taken away.
    const sandy = (all) =>
      all.every((i) => {
        const q = 12 * i,
          [R, G, B] = [p[q + 6], p[q + 7], p[q + 8]];
        return R > G && G > 0.5 * R && R > 1.6 * B && R < 5 * B;
      });
    // An old beach is one large sheet, whatever its height. A stone, a towel
    // or a plank lying on the sand is a small piece and keeps its top.
    const parent = new Map(),
      pin = new Map(),
      root = (k) => {
        while (parent.get(k) !== k) {
          parent.set(k, parent.get(parent.get(k)));
          k = parent.get(k);
        }
        return k;
      };
    const spot = (i) => {
      if (!pin.has(i)) pin.set(i, `${round(p[12 * i] * 500)},${round(p[12 * i + 2] * 500)}`);
      return pin.get(i);
    };
    for (let t = 0; t < b.indices.length; t += 3) {
      const q = [b.indices[t], b.indices[t + 1], b.indices[t + 2]];
      if (!q.every(low)) continue;
      for (const i of q) if (!parent.has(spot(i))) parent.set(spot(i), spot(i));
      for (const i of [q[1], q[2]]) parent.set(root(spot(i)), root(spot(q[0])));
    }
    const box = new Map(),
      tall = new Map();
    for (const i of pin.keys())
      if (parent.has(spot(i))) {
        const k = root(spot(i)),
          y = p[12 * i + 1],
          e = tall.get(k);
        if (!e) tall.set(k, [y, y]);
        else {
          e[0] = min(e[0], y);
          e[1] = max(e[1], y);
        }
      }
    // A flat stone with a bevelled edge stays or goes as a whole.
    const slab = (i) => {
      const e = tall.get(root(spot(i)));
      return e[1] - e[0] > 0.006 && e[1] > 0.014;
    };
    for (const i of pin.keys())
      if (parent.has(spot(i))) {
        const k = root(spot(i)),
          [x, z] = [p[12 * i], p[12 * i + 2]],
          e = box.get(k);
        if (!e) box.set(k, [x, x, z, z]);
        else {
          e[0] = min(e[0], x);
          e[1] = max(e[1], x);
          e[2] = min(e[2], z);
          e[3] = max(e[3], z);
        }
      }
    const warm = (i) => p[12 * i + 6] > p[12 * i + 7] && p[12 * i + 7] > p[12 * i + 8];
    const sheet = (i, j, k) => {
      const e = box.get(root(spot(i)));
      return max(e[1] - e[0], e[3] - e[2]) > 1.6 && warm(i) && warm(j) && warm(k);
    };
    const teal = (all) =>
      all.some((i) => {
        const q = 12 * i;
        return p[q + 7] > 1.25 * p[q + 6] && p[q + 8] > 1.15 * p[q + 6];
      });
    for (let t = 0; t < b.indices.length; t += 3) {
      const [i, j, k] = [b.indices[t], b.indices[t + 1], b.indices[t + 2]];
      // Painted foam and wave strokes float a little higher than flat water.
      const stroke = (i) => {
        const q = 12 * i,
          [R, G, B] = [p[q + 6], p[q + 7], p[q + 8]];
        return (
          p[q + 1] < 0.14 &&
          p[q + 1] > -0.4 &&
          p[q + 4] > 0.75 &&
          (min(R, G, B) > 0.5 || (G > 1.25 * R && B > 1.25 * R && B > 0.75 * G))
        );
      };
      if (!pond && stroke(i) && stroke(j) && stroke(k)) {
        const x = (p[12 * i] + p[12 * j] + p[12 * k]) / 3,
          z = (p[12 * i + 2] + p[12 * j + 2] + p[12 * k + 2]) / 3,
          X = round(x),
          Z = round(z);
        // Foam once drawn round a reef lies on its foot, a little inland.
        const at = land.at(X, Z),
          paved = [-1, 0, 1].some((v) => [-1, 0, 1].some((u) => bridges(land.trait(X + u, Z + v))));
        const blue =
          teal([i, j, k]) &&
          [i, j, k].every(
            (i) =>
              p[12 * i + 8] > 0.75 * p[12 * i + 7] &&
              p[12 * i + 7] > 0.3 &&
              (!paved || (p[12 * i + 1] < 0.06 && p[12 * i + 7] > 1.7 * p[12 * i + 6])),
          );
        if (
          !falls(X, Z) &&
          (blue || !paved) &&
          out(x, z) >
            (at === WALL &&
            land.isWet(round(x + 0.4), Z) +
              land.isWet(round(x - 0.4), Z) +
              land.isWet(X, round(z + 0.4)) +
              land.isWet(X, round(z - 0.4))
              ? -0.5
              : 0.05)
        )
          continue;
      }
      if (low(i) && low(j) && low(k)) {
        const x = (p[12 * i] + p[12 * j] + p[12 * k]) / 3,
          z = (p[12 * i + 2] + p[12 * j + 2] + p[12 * k + 2]) / 3,
          X = round(x),
          Z = round(z);
        // An apron that reaches far into a joining map would lie on that map's sea.
        const inside = (u, v) =>
          near.some(
            (p) =>
              p.map !== map &&
              u > p.x - 0.4 &&
              v > p.z - 0.4 &&
              u < p.x + p.map.width - 0.6 &&
              v < p.z + p.map.height - 0.6,
          );
        if (
          inside(x, z) ||
          [i, j, k].some((q) => inside(lerp(p[12 * q], x, 0.05), lerp(p[12 * q + 2], z, 0.05)))
        )
          continue;
        if (cfg.keep?.(x, z)) {
          keep.push(i, j, k);
          continue;
        }
        const kind = land.at(X, Z),
          deck = bridges(land.trait(X, Z)),
          top = max(p[12 * i + 1], p[12 * j + 1], p[12 * k + 1]);
        // Old water that ran in under a bank would show as shards at its edge.
        if (
          top < 0.06 &&
          !deck &&
          !falls(X, Z) &&
          out(x, z) > -1.3 &&
          teal([i, j, k]) &&
          [i, j, k].every((q) => p[12 * q + 8] > 0.12 && p[12 * q + 8] > 0.75 * p[12 * q + 7])
        )
          continue;
        if (
          !(top > 0.03 && falls(X, Z)) &&
          !(deck && top > 0.008) &&
          ((out(x, z) > 0.0 && (kind !== DRY || land.isSand(X, Z))) ||
            (sample(g, x, z) > 0.12 &&
              (teal([i, j, k]) ||
                top < (sheet(i, j, k) ? 0.055 : slab(i) ? 0 : sandy([i, j, k]) ? 0.03 : 0.012))))
        )
          continue;
      }
      keep.push(i, j, k);
    }
    b.indices = keep;
    if (cfg.meadow !== false)
      for (let i = 0; i < p.length; i += 12)
        if (p[i + 1] < 0.02 && p[i + 1] > -0.05 && p[i + 4] > 0.9) {
          const d = out(p[i], p[i + 2]),
            k = smooth(-0.85, -0.4, d);
          // The tint of old water that had run into the ground.
          if (
            d < 0.2 &&
            d > -1.5 &&
            b.material === 1 &&
            !land.isSand(round(p[i]), round(p[i + 2])) &&
            p[i + 8] > 0.17 &&
            p[i + 7] > p[i + 6] &&
            p[i + 8] > 0.55 * p[i + 7]
          ) {
            const m = meadow(p[i], p[i + 2]);
            for (let a = 0; a < 3; a++) p[i + 6 + a] = m[a];
          }
          if (k > 0 && d < 0.05 && turfy(p[i], p[i + 2]) && sample(g, p[i], p[i + 2]) < 0.05) {
            const m = meadow(p[i], p[i + 2]);
            for (let a = 0; a < 3; a++) p[i + 6 + a] = lerp(p[i + 6 + a], m[a], k);
          }
        }
  }
  return {
    draw,
    trim,
    rock,
    stack,
    hug,
    ground,
    at: origin,
    out,
    cover,
    outline,
    land,
    stats,
    waterline,
    origin,
  };
}
// Hand finished pieces to the map's own batches, each to one five-tile square.
function pour(builder, pieces) {
  for (const { material, points, indices } of pieces) {
    if (!indices.length) continue;
    let x = 0,
      z = 0;
    for (const { p } of points) ((x += p[0] / points.length), (z += p[2] / points.length));
    const b = builder.batch(x, z, material),
      base = b.count,
      lap = material > 40 ? (b.lap ??= []) : undefined;
    for (const { p, n, c, uv, wind, tree } of points) {
      b.points.push(...p, ...n, ...c, ...uv, wind / 255);
      lap?.push(tree / 255);
    }
    for (const i of indices) b.indices.push(base + i);
  }
}
