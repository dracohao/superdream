// Jump-down ledges as steps in the land, for every outdoor map.
//
// ledgeLand(map) reads the jump tiles from the cartridge and joins them into
// lines. Behind a line the ground swells up over about two tiles, at the line
// it breaks off, and at both ends the bank turns uphill and runs out. The
// finished scene of a map is then raised, whoever drew it: flat ground is cut
// along the line and bent, blades and things ride up whole. Last the bank is
// built: turf hanging over the lip, earth with roots and stones, crumbled soil
// and tufts at the foot. Colours come from the ground that is already there.
//
// The app reads the same heights from `relief` in the pack, for everybody who
// walks there. Collision and jumps stay in the cartridge.
import * as T from "three";
const { sin, cos, PI, hypot, min, max, floor, ceil, round, abs, sqrt, exp, atan2 } = Math;
const sat = (k) => min(1, max(0, k));
const smooth = (x, a, b) => {
  const k = sat((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const lerp = (a, b, k) => a + (b - a) * k;
const color = (c) => new T.Color(c);
const rgb = (c) => [c.r, c.g, c.b];
const mixed = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const times = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

// The step at the lip, in tiles, and how far the swell reaches behind it.
export const step = 0.64;
const back = 2.3,
  spacing = 0.065,
  rate = 4;
// Jump behaviours of the cartridge: which way one drops, x and z.
const drops = {
  0x38: [1, 0],
  0x39: [-1, 0],
  0x3a: [0, -1],
  0x3b: [0, 1],
  0x3c: [1, -1],
  0x3d: [-1, -1],
  0x3e: [1, 1],
  0x3f: [-1, 1],
};

// A ball with shared corners: [corners, faces].
const balls = [];
const ball = (detail) =>
  (balls[detail] ??= (() => {
    const a = new T.IcosahedronGeometry(1, detail).attributes.position,
      ids = new Map(),
      corners = [],
      faces = [];
    for (let i = 0; i < a.count; i++) {
      const v = [a.getX(i), a.getY(i), a.getZ(i)],
        k = v.map((e) => round(e * 1e4)).join();
      if (!ids.has(k)) {
        ids.set(k, corners.length);
        corners.push(v);
      }
      if (i % 3 === 0) faces.push([]);
      faces[faces.length - 1].push(ids.get(k));
    }
    return [corners, faces];
  })());

// What the ground is made of where it breaks: from the shade under the lip to
// the dry foot, the stones in it, how many, how strongly it is bedded, roots.
const meadow = {
  soils: [0x3b2b1f, 0x5f452f, 0x7c5c3c, 0x99774d, 0xb99a6e],
  stones: [0x858a76, 0x98967e, 0x71756a, 0xa49b7c, 0x857c62],
  many: 1,
  beds: 1,
  roots: 1,
  slope: 1,
};
const tuff = {
  soils: [0x452a1f, 0x77452d, 0x985a38, 0xb77a4b, 0xd19c6b],
  stones: [0xa5694a, 0x8a5a4a, 0xbf8a62, 0x7d6a5e],
  many: 1,
  beds: 1.4,
  roots: 0.8,
  slope: 1,
};
const ash = {
  soils: [0x5a5157, 0x91868a, 0xaca1a0, 0xc2b7b2, 0xd8cfc8],
  stones: [0x7d7680, 0x958e94, 0xa08078, 0xb9b0ad],
  many: 1.3,
  beds: 0.6,
  roots: 0.4,
  slope: 0.9,
  fine: 1,
};
const rock = {
  soils: [0x4d2a24, 0x80432f, 0xa35a3a, 0xc47c4e, 0xdfa36e],
  stones: [0xa3533c, 0xc27048, 0x8a4636, 0xd8935f],
  many: 1.6,
  beds: 2,
  roots: 0.15,
  slope: 0.6,
};
const earths = { 0.27: tuff, 0.28: ash, 24.13: rock };

// ---- noise ----
function hash(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y = 0) {
  const i = floor(x),
    j = floor(y),
    u = x - i,
    v = y - j,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b) * 2 - 1;
}
const fbm = (x, y) =>
  0.55 * noise(x, y) + 0.3 * noise(2.1 * x + 7, 2.1 * y - 3) + 0.15 * noise(4.3 * x - 5, 4.3 * y + 11);

const grassy = (c) => smooth(c[1] / max(0.001, c[0]), 0.98, 1.25);

// ---- the lines ----
function chains(map) {
  const cells = new Map();
  for (let z = 0; z < map.height; z++)
    for (let x = 0; x < map.width; x++) {
      const n = drops[map.behavior(x, z)];
      if (n)
        cells.set(x + "," + z, { x, z, n: [n[0] / hypot(...n), n[1] / hypot(...n)], next: null, prev: null });
    }
  // Walking a line, the low side is on the right: s = (n.z, -n.x).
  const along = (c) => [c.n[1], -c.n[0]],
    links = [];
  for (const a of cells.values())
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const b = cells.get(a.x + dx + "," + (a.z + dz));
        if (!b || b === a) continue;
        const r = hypot(dx, dz),
          sa = along(a),
          sb = along(b),
          p = (dx * sa[0] + dz * sa[1]) / r,
          q = (dx * sb[0] + dz * sb[1]) / r;
        if (min(p, q) < -0.1 || p + q < 0.7) continue;
        links.push([p + q - 0.5 * (r - 1) + 0.3 * (a.n[0] * b.n[0] + a.n[1] * b.n[1]), a, b]);
      }
  links.sort((a, b) => b[0] - a[0]);
  for (const [, a, b] of links)
    if (!a.next && !b.prev) {
      let end = b;
      while (end.next && end !== a) end = end.next;
      if (end === a) continue;
      a.next = b;
      b.prev = a;
    }
  return [...cells.values()]
    .filter((c) => !c.prev)
    .map((c) => {
      const run = [];
      for (; c; c = c.next) run.push(c);
      return run;
    });
}

function curve(run, map, grass) {
  const along = (c) => [c.n[1], -c.n[0]],
    first = run[0],
    last = run[run.length - 1];
  // The lip lies a little beyond the middle of the tile, as in the artwork.
  const mid = (c, a = 0, b = 0.1) => [c.x + a * along(c)[0] + b * c.n[0], c.z + a * along(c)[1] + b * c.n[1]];
  const shut = (c, k) => {
    const s = along(c),
      x = c.x + k * round(s[0]),
      z = c.z + k * round(s[1]);
    return map.solid(x, z) && !drops[map.behavior(x, z)];
  };
  // How far an open end may run: up to another kind of ground, or into the wall.
  const room = (c, k) => {
    const own = grass(...mid(c));
    for (let a = 0.3; a < 2.8; a += 0.1) {
      const [x, z] = mid(c, a * k);
      if (abs(grass(x, z) - own) > 0.35) return a - 0.2;
      if (a > 0.6 && map.solid(round(x), round(z))) return a;
    }
    return 2.8;
  };
  // Two ends are never alike. The one with more room runs out long and low and
  // swings downhill, the other turns up into the meadow sooner. Against a wall
  // of trees or rock the bank runs on into it.
  const free = [room(first, -1), room(last, 1)],
    far = free[0] + 0.5 * hash(first.x, first.z) > free[1] + 0.5 * hash(last.x, last.z) ? 0 : 1;
  const ends = [first, last].map((c, i) => {
    const k = i ? 1 : -1,
      some = hash(c.x * 7 + i, c.z * 13),
      long = i === far;
    if (shut(c, k)) return { p: [mid(c, 0.55 * k), mid(c, 1.1 * k, 0.05)], fade: 0.5, power: 1 };
    const r = max(0.3, min(free[i], long ? 1.9 + 0.6 * some : 0.9 + 0.35 * some)),
      turn = long ? 0.18 + 0.2 * some : -0.75 * min(1, r);
    return {
      p: [0.3, 0.6, 0.85, 1].map((u) => mid(c, k * r * u, 0.1 + turn * u * u)),
      fade: r + min(long ? 1.05 : 1, 0.55 * run.length),
      power: long ? 1.6 : 1.25,
    };
  });
  let p = [...[...ends[0].p].reverse(), ...run.map((c) => mid(c)), ...ends[1].p];
  for (let i = 0; i < 4; i++) {
    const q = [p[0]];
    for (let j = 1; j < p.length; j++) {
      const a = p[j - 1],
        b = p[j];
      q.push(
        [lerp(a[0], b[0], 0.25), lerp(a[1], b[1], 0.25)],
        [lerp(a[0], b[0], 0.75), lerp(a[1], b[1], 0.75)],
      );
    }
    q.push(p[p.length - 1]);
    p = q;
  }
  const even = (p, gap) => {
    const out = [p[0]];
    let left = gap;
    for (let j = 1; j < p.length; j++) {
      let [x, z] = p[j - 1],
        d = hypot(p[j][0] - x, p[j][1] - z);
      while (d >= left) {
        x += ((p[j][0] - x) * left) / d;
        z += ((p[j][1] - z) * left) / d;
        d -= left;
        left = gap;
        out.push([x, z]);
      }
      left -= d;
    }
    return out;
  };
  p = even(p, spacing);
  const normals = (p, w) =>
    p.map((_, i) => {
      const a = p[max(0, i - w)],
        b = p[min(p.length - 1, i + w)],
        r = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / r, (b[0] - a[0]) / r];
    });
  // The line wanders by about a tenth of a tile.
  const n0 = normals(p, 6);
  p = p.map(([x, z], i) => {
    const w = 0.19 * noise(x * 0.71 + 3, z * 0.71) + 0.06 * noise(x * 2.7, z * 2.7 + 9);
    return [x + w * n0[i][0], z + w * n0[i][1]];
  });
  p = even(p, spacing);
  const n = normals(p, 5),
    size = (p.length - 1) * spacing;
  return p.map(([x, z], i) => {
    const s = i * spacing,
      a = smooth(s, 0, ends[0].fade) ** ends[0].power,
      b = smooth(size - s, 0, ends[1].fade) ** ends[1].power;
    // Low where it begins, and up and down in between.
    return {
      x,
      z,
      n: n[i],
      s,
      h: step * a * b * (1 + 0.24 * noise(x * 0.55 + 20, z * 0.55) + 0.08 * noise(x * 1.7, z * 1.7 - 8)),
    };
  });
}

/// Runs an older drawing of a ledge and throws away what it adds to `stores`,
/// so the rest of the map keeps its place in the row of random numbers.
export function aside(stores, draw) {
  const undo = [],
    look = (o) => {
      if (Array.isArray(o)) {
        const n = o.length;
        undo.push(() => (o.length = n));
        if (Array.isArray(o[0])) o.forEach(look);
      } else if (o instanceof Map) {
        const keys = new Set(o.keys());
        undo.push(() => {
          for (const k of [...o.keys()]) if (!keys.has(k)) o.delete(k);
        });
        for (const v of o.values()) look(v);
      } else if (o && typeof o === "object" && !o.isColor)
        for (const v of Object.values(o)) if (v && typeof v === "object") look(v);
    };
  stores.forEach(look);
  draw();
  undo.forEach((f) => f());
}

export function ledgeLand(map, key) {
  if (map.indoor) return null;
  const runs = chains(map),
    lines = [];
  if (!runs.length) return null;
  const lay = (grass) =>
    runs.map((run) => {
      const p = curve(run, map, grass),
        near = p.filter((_, i) => i % 3 === 0);
      const box = [
        min(...p.map((a) => a.x)),
        max(...p.map((a) => a.x)),
        min(...p.map((a) => a.z)),
        max(...p.map((a) => a.z)),
      ];
      return { p, near, box, run };
    });
  const reach = back + 0.35;
  // d > 0 is the high side. h is the height this line gives there.
  function sample(line, x, z, side = 0) {
    const [x0, x1, z0, z1] = line.box;
    if (x < x0 - reach || x > x1 + reach || z < z0 - reach || z > z1 + reach) return null;
    let best = 1e9,
      at = 0;
    const { near, p } = line;
    for (let i = 0; i < near.length; i++) {
      const q = near[i],
        r = (q.x - x) ** 2 + (q.z - z) ** 2;
      if (r < best) {
        best = r;
        at = i;
      }
    }
    if (best > reach * reach) return null;
    for (let i = max(0, at * 3 - 3), e = min(p.length - 1, at * 3 + 3), b = 1e9; i <= e; i++) {
      const r = (p[i].x - x) ** 2 + (p[i].z - z) ** 2;
      if (r < b) {
        b = best = r;
        at = i;
      }
    }
    const o = p[at],
      d = -((x - o.x) * o.n[0] + (z - o.z) * o.n[1]);
    if (!side) side = d > 0 ? 1 : -1;
    const far = sqrt(best);
    let h = 0;
    if (side > 0) {
      // Weigh the crest nearby, so the swell has no crease where the line turns.
      let sum = 0,
        all = 0;
      const soft = 0.05 + 0.34 * far;
      for (const q of near) {
        const w = exp((far - hypot(q.x - x, q.z - z)) / soft);
        sum += w * q.h;
        all += w;
      }
      const crest = lerp(o.h, sum / all, smooth(far, 0, 0.4));
      const r = back * (1 + 0.13 * noise(x * 0.5 + 40, z * 0.5)),
        k = far / r;
      // Nearly level along the edge, then down to the meadow behind.
      h = crest * (0.55 * (1 - smooth(k, 0.1, 1)) + 0.45 * (1 - sat((k - 0.1) / 0.9)) ** 1.5);
    }
    return { d: abs(d) < 1e-9 ? 0 : side * max(abs(d), d * side < 0 ? 0 : far), h, o, at, crest: o.h };
  }
  const height = (x, z) => {
    let h = 0;
    for (const l of lines) h += sample(l, x, z)?.h ?? 0;
    return h;
  };

  // ---- raising what is there ----
  function raise(batches, make) {
    const ground = new Map(),
      cell = (x, z) => floor(x * 4) + "," + floor(z * 4);
    const work = [];
    for (const b of batches) {
      const p = b.points,
        n = p.length / 12;
      if (!n) continue;
      const up = Int32Array.from({ length: n }, (_, i) => i),
        root = (i) => {
          while (up[i] !== i) i = up[i] = up[up[i]];
          return i;
        };
      for (let i = 0; i < b.indices.length; i += 3) {
        const a = root(b.indices[i]);
        up[root(b.indices[i + 1])] = a;
        up[root(b.indices[i + 2])] = a;
      }
      // Things are often loose triangles. Corners in one place belong together.
      if (b.material !== 1 && b.material !== 6) {
        const same = new Map();
        for (let i = 0; i < n; i++) {
          const k =
              round(p[i * 12] * 2000) + "," + round(p[i * 12 + 1] * 2000) + "," + round(p[i * 12 + 2] * 2000),
            o = same.get(k);
          if (o === undefined) same.set(k, i);
          else up[root(i)] = root(o);
        }
      }
      const parts = new Map();
      for (let i = 0; i < n; i++) {
        const r = root(i),
          x = p[i * 12],
          y = p[i * 12 + 1],
          z = p[i * 12 + 2];
        let g = parts.get(r);
        if (!g) parts.set(r, (g = { x0: x, x1: x, y0: y, y1: y, z0: z, z1: z, foot: [] }));
        g.x0 = min(g.x0, x);
        g.x1 = max(g.x1, x);
        g.y0 = min(g.y0, y);
        g.y1 = max(g.y1, y);
        g.z0 = min(g.z0, z);
        g.z1 = max(g.z1, z);
      }
      for (let i = 0; i < n; i++) {
        const g = parts.get(root(i));
        if (p[i * 12 + 1] < g.y0 + 0.004) g.foot.push(i);
      }
      for (const g of parts.values()) {
        g.flat =
          (g.y1 - g.y0 < 0.012 && abs(g.y0) < 0.1) ||
          max(g.x1 - g.x0, g.z1 - g.z0) > (g.y1 - g.y0 > 0.3 ? 3 : 1.3);
        // Only ground is cut. Walls and rocks that reach over a line stay whole.
        g.whole = g.y1 - g.y0 > 0.3;
        // A log or rail lying down follows the ground too.
        if (
          !g.flat &&
          b.material !== 6 &&
          g.y0 < 0.08 &&
          g.y1 - g.y0 < 0.36 &&
          max(g.x1 - g.x0, g.z1 - g.z0) > 0.8
        )
          g.lies = true;
        g.cx = g.foot.reduce((a, i) => a + p[i * 12], 0) / g.foot.length;
        g.cz = g.foot.reduce((a, i) => a + p[i * 12 + 2], 0) / g.foot.length;
      }
      // What hangs or leans, like the board of a sign, goes with what carries it.
      if (b.material !== 1 && b.material !== 6) {
        const all = [...parts.values()].filter((g) => !g.flat).sort((a, c) => a.y0 - c.y0),
          pad = 0.03;
        for (const g of all)
          if (g.y0 > 0.08) {
            const on = all.find(
              (c) =>
                c !== g &&
                c.y0 < g.y0 - 0.02 &&
                c.x0 < g.x1 + pad &&
                c.x1 > g.x0 - pad &&
                c.y1 > g.y0 - pad &&
                c.z0 < g.z1 + pad &&
                c.z1 > g.z0 - pad,
            );
            if (on) {
              g.cx = on.cx;
              g.cz = on.cz;
            }
          }
      }
      work.push({ b, root, parts, n });
      if (b.material === 1)
        for (let i = 0; i < n; i++)
          if (abs(p[i * 12 + 1]) < 0.03) {
            const k = cell(p[i * 12], p[i * 12 + 2]);
            if (!ground.has(k)) ground.set(k, []);
            const g = parts.get(root(i)),
              q = p.slice(i * 12, i * 12 + 12);
            // Crumbs and petals lying about say little about the ground.
            q.push(max(g.x1 - g.x0, g.z1 - g.z0) > 0.45 ? 1 : 0.02);
            ground.get(k).push(q);
          }
    }
    // The colour of the ground as it was drawn.
    const tint = (x, z) => {
      const found = [];
      for (let r = 1; r < 5 && found.length < 4; r++) {
        found.length = 0;
        for (let i = -r; i <= r; i++)
          for (let j = -r; j <= r; j++)
            for (const q of ground.get(floor(x * 4) + i + "," + (floor(z * 4) + j)) ?? []) found.push(q);
      }
      if (!found.length) return [0.25, 0.4, 0.08];
      // Of several layers the topmost is the one that shows.
      let sum = [0, 0, 0],
        all = 0,
        top = -1;
      for (const q of found) if (q[12] === 1 && hypot(q[0] - x, q[2] - z) < 0.5) top = max(top, q[1]);
      for (const q of found) {
        const w =
          (q[12] * exp(-max(0, top - q[1]) * 500)) / (0.004 + (q[0] - x) ** 2 + (q[2] - z) ** 2) + 1e-9;
        all += w;
        for (let c = 0; c < 3; c++) sum[c] += w * q[6 + c];
      }
      return Object.assign(
        sum.map((a) => a / all),
        { top: max(0, top) },
      );
    };
    lines.push(...lay((x, z) => grassy(tint(x, z))));
    // How the slope takes the light, and the shade the bank leaves at its foot.
    const kind = earths[key] ?? meadow;
    const light = (x, z, lone) => {
      const e = 0.06,
        side = lone ?? 0;
      let gx = 0,
        gz = 0,
        foot = 1;
      for (const l of lines) {
        const c = sample(l, x, z);
        if (!c) continue;
        if (c.d > 0) {
          gx += (sample(l, x + e, z, 1)?.h ?? 0) - (sample(l, x - e, z, 1)?.h ?? 0);
          gz += (sample(l, x, z + e, 1)?.h ?? 0) - (sample(l, x, z - e, 1)?.h ?? 0);
        } else foot *= 1 - 0.5 * min(1, c.crest / 0.4) * (1 - smooth(-c.d, 0.1, 0.95));
        if (c.d >= 0) foot *= 1 + 0.23 * min(1, c.crest / 0.35) * (1 - smooth(c.d, 0.1, 0.62));
      }
      gx /= 2 * e;
      gz /= 2 * e;
      const r = hypot(gx, 1, gz),
        slope = (-gx * 0.83 + 0.51 - gz * 0.55) / r / 0.51;
      return foot * min(1.2, max(0.64, lerp(1, slope, 1.2 * kind.slope)));
    };
    for (const { b, root, parts, n } of work) {
      const p = b.points,
        flat = new Uint8Array(n),
        base = (b.base = new Map());
      const seen = (x, z) =>
        lines.some(
          (l) => x > l.box[0] - reach && x < l.box[1] + reach && z > l.box[2] - reach && z < l.box[3] + reach,
        );
      let any = false;
      for (const g of parts.values()) {
        g.near =
          seen((g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2) ||
          seen(g.x0, g.z0) ||
          seen(g.x1, g.z1) ||
          seen(g.x0, g.z1) ||
          seen(g.x1, g.z0);
        if (!g.near) continue;
        any = true;
        if (g.flat) continue;
        g.lift = height(g.cx, g.cz);
        if (g.lies) {
          // Its two ends rest on the ground, the piece between stays straight.
          const wide = g.x1 - g.x0 > g.z1 - g.z0,
            a = wide ? [g.x0, g.cz] : [g.cx, g.z0],
            c = wide ? [g.x1, g.cz] : [g.cx, g.z1];
          const e = [0.12, 0.88].map((k) => height(lerp(a[0], c[0], k), lerp(a[1], c[1], k)));
          g.tilt = (x, z) => {
            const k = wide ? (x - g.x0) / (g.x1 - g.x0) : (z - g.z0) / (g.z1 - g.z0);
            return e[0] + ((k - 0.12) / 0.76) * (e[1] - e[0]);
          };
        }
        for (const l of lines) {
          const c = sample(l, g.cx, g.cz);
          // Nothing grows out of the open earth.
          if (c && b.material === 6 && c.crest > 0.05 && c.d < 0.06 && c.d > -0.36 * min(1, c.crest / step))
            g.gone = true;
        }
        g.light = b.material === 6 ? light(g.cx, g.cz) : 1;
      }
      if (!any) continue;
      for (let i = 0; i < n; i++) {
        const g = parts.get(root(i)),
          k = i * 12;
        if (!g.near) continue;
        if (g.flat) {
          flat[i] = 1;
          continue;
        }
        p[k + 1] += g.tilt ? g.tilt(p[k], p[k + 2]) : g.lift;
        for (let c = 6; c < 9; c++) p[k + c] *= g.light;
        if (b.material === 6) base.set(i, g.lift);
      }
      const forced = new Map(),
        old = b.indices,
        halves = new Map(),
        out = [],
        bend = [],
        whole = [];
      const push = (a) => {
        p.push(...a);
        return p.length / 12 - 1;
      };
      const at = (i) => p.slice(i * 12, i * 12 + 12);
      const between = (i, j, k) => at(i).map((v, c) => lerp(v, p[j * 12 + c], k));
      const long = (i, j) => {
        const x = (p[i * 12] + p[j * 12]) / 2,
          z = (p[i * 12 + 2] + p[j * 12 + 2]) / 2,
          r = hypot(p[i * 12] - p[j * 12], p[i * 12 + 2] - p[j * 12 + 2]);
        if (r < 0.15) return false;
        for (const l of lines) {
          const c = sample(l, x, z);
          if (c && ((r > 0.42 && (c.d > 0 || c.d > -1.1)) || (c.crest > 0.02 && c.d > -0.5 && c.d < 0.3)))
            return true;
        }
        return r > 0.6 && seen(x, z);
      };
      const half = (i, j) => {
        const key = i < j ? i + "," + j : j + "," + i;
        if (!halves.has(key)) halves.set(key, long(i, j) ? push(between(min(i, j), max(i, j), 0.5)) : -1);
        return halves.get(key);
      };
      const fine = (i, j, k, deep) => {
        const a = deep ? half(i, j) : -1,
          c = deep ? half(j, k) : -1,
          e = deep ? half(k, i) : -1,
          m = (a >= 0) + (c >= 0) + (e >= 0);
        if (!m) return void bend.push([i, j, k]);
        const go = (...q) => fine(...q, deep - 1);
        if (m === 3) {
          go(i, a, e);
          go(a, j, c);
          go(e, c, k);
          go(a, c, e);
        } else if (m === 1) {
          if (a >= 0) {
            go(i, a, k);
            go(a, j, k);
          } else if (c >= 0) {
            go(j, c, i);
            go(c, k, i);
          } else {
            go(k, e, j);
            go(e, i, j);
          }
        } else if (a < 0) {
          go(k, e, c);
          go(e, i, j);
          go(e, j, c);
        } else if (c < 0) {
          go(i, a, e);
          go(a, j, k);
          go(a, k, e);
        } else {
          go(j, c, a);
          go(c, k, i);
          go(c, i, a);
        }
      };
      for (let i = 0; i < old.length; i += 3) {
        const [a, c, e] = [old[i], old[i + 1], old[i + 2]];
        if (a < n && parts.get(root(a)).gone) continue;
        if (flat[a]) fine(a, c, e, 6);
        else out.push(a, c, e);
        if (flat[a] && parts.get(root(a)).whole) whole.push(...bend.splice(0));
      }
      // Cut along every line that is a real step here.
      let pieces = bend;
      lines.forEach((l, id) => {
        const next = [],
          cuts = new Map(),
          side = new Map();
        const where = (i) => {
          if (!side.has(i)) side.set(i, forced.get(i)?.get(id) ? null : sample(l, p[i * 12], p[i * 12 + 2]));
          return side.get(i);
        };
        for (const t of pieces) {
          const q = t.map(where);
          if (
            q.some((c) => !c || abs(c.d) > 1) ||
            q.every((c) => c.d > 0) ||
            q.every((c) => c.d <= 0) ||
            max(...q.map((c) => c.crest)) < 0.004
          ) {
            next.push(t);
            continue;
          }
          const poly = [[], []];
          for (let k = 0; k < 3; k++) {
            const i = t[k],
              j = t[(k + 1) % 3],
              u = q[k].d,
              v = q[(k + 1) % 3].d;
            poly[u > 0 ? 0 : 1].push(i);
            if (u > 0 === v > 0) continue;
            const key = i < j ? i + "," + j : j + "," + i;
            if (!cuts.has(key)) {
              const e = between(i, j, u / (u - v)),
                pair = [push(e), push(e)];
              pair.forEach((w, s) => {
                const f = new Map([...(forced.get(i) ?? [])].filter(([a]) => forced.get(j)?.has(a)));
                f.set(id, s ? -1 : 1);
                forced.set(w, f);
              });
              cuts.set(key, pair);
            }
            poly[0].push(cuts.get(key)[0]);
            poly[1].push(cuts.get(key)[1]);
          }
          for (const f of poly) for (let k = 2; k < f.length; k++) next.push([f[0], f[k - 1], f[k]]);
        }
        pieces = next;
      });
      pieces = pieces.concat(whole);
      const done = new Uint8Array(p.length / 12);
      for (const t of pieces)
        for (const i of t) {
          out.push(i);
          if (done[i]) continue;
          done[i] = 1;
          const x = p[i * 12],
            z = p[i * 12 + 2];
          if (!seen(x, z)) continue;
          let h = 0;
          lines.forEach((l, id) => (h += sample(l, x, z, forced.get(i)?.get(id))?.h ?? 0));
          p[i * 12 + 1] += h;
          if (b.material === 1 || b.material === 6) {
            const k = light(x, z);
            for (let c = 6; c < 9; c++) p[i * 12 + c] *= k;
          }
          if (b.material === 6) base.set(i, h);
        }
      b.indices = out;
    }
    for (const l of lines) bank(l, tint, light, make);
  }

  // ---- the bank itself ----
  function bank(line, tint, light, make) {
    const { p } = line;
    let seed = 77 + floor(abs(p[0].x * 131 + p[0].z * 7919));
    const rand = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const low = (q, o) => {
      const x = q.x + q.n[0] * o,
        z = q.z + q.n[1] * o;
      let h = 0;
      for (const l of lines) h += sample(l, x, z, l === line ? -1 : 0)?.h ?? 0;
      return h;
    };
    const high = (q, o) => {
      const x = q.x + q.n[0] * o,
        z = q.z + q.n[1] * o;
      let h = 0;
      for (const l of lines) h += sample(l, x, z, l === line ? 1 : 0)?.h ?? 0;
      return h;
    };
    const land = earths[key] ?? meadow,
      soils = land.soils.map((c) => rgb(color(c)));
    const put = (b, x, y, z, c, w = 0, n = [0, 1, 0], ground) => {
      b.point(x, y, z, { r: c[0], g: c[1], b: c[2] }, w, ...n);
      if (ground !== undefined) b.base.set(b.count - 1, ground);
      return b.count - 1;
    };
    const batch = (q, kind) => {
      const b = make(q.x, q.z, kind);
      b.base ??= new Map();
      return b;
    };
    // Everything a column needs, once.
    const cols = p.map((q) => {
      const k = q.h / step,
        near = tint(q.x - q.n[0] * 0.16, q.z - q.n[1] * 0.16),
        foot = tint(q.x + q.n[0] * 0.34, q.z + q.n[1] * 0.34),
        g = grassy(near);
      const clump = sat(0.5 + 0.95 * fbm(q.x * 2.3 + 5, q.z * 2.3)),
        slip = max(
          1 -
            smooth(
              k + 0.2 * noise(q.x * 1.6 + 2, q.z * 1.6) + 0.13 * noise(q.x * 5.7, q.z * 5.7 + 8),
              0.16,
              0.56,
            ),
          0.62 * g * smooth(noise(q.x * 0.72 + 14, q.z * 0.72 - 6), 0.62, 0.86),
        ),
        bite = smooth(noise(q.x * 1.7 - 9, q.z * 1.7), 0.25, 0.75);
      return {
        ...q,
        k,
        near,
        foot,
        lay: near.top ?? 0,
        g,
        clump,
        bite,
        slip,
        top: high(q, 0),
        out: sqrt(sat(k)) * lerp(0.035, 0.035 + 0.075 * clump, g) * (1 - 0.75 * bite),
        thick: sqrt(sat(k)) * lerp(0.035, 0.05 + 0.05 * clump, g),
      };
    });
    // Rows of the profile. Turf rolls over and tucks under; earth falls away
    // below it and fans out into the ground.
    const sheet = (kind, rows, shape, open = () => true) => {
      const rowsOf = cols.map((q, i) => Array.from({ length: rows }, (_, j) => shape(q, j, i)));
      const pos = (i, j) => rowsOf[max(0, min(cols.length - 1, i))][max(0, min(rows - 1, j))];
      const normal = (i, j) => {
        const a = pos(i - 1, j),
          b = pos(i + 1, j),
          c = pos(i, j - 1),
          d = pos(i, j + 1);
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
        const n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]],
          r = hypot(...n) || 1;
        return n.map((a) => a / r);
      };
      const ids = new Map();
      for (let i = 1; i < cols.length; i++) {
        if (max(cols[i].h, cols[i - 1].h) < 0.012 || (!open(cols[i]) && !open(cols[i - 1]))) continue;
        const b = batch(cols[i], kind),
          key = (a, j) => {
            const k = a + "," + j + "," + b.id;
            if (!ids.has(k)) {
              const q = pos(a, j);
              ids.set(k, put(b, q[0], q[1], q[2], q[3], 0, normal(a, j)));
            }
            return ids.get(k);
          };
        b.id ??= hash(b.count, i) + cols[i].x;
        for (let j = 1; j < rows; j++) {
          const a = key(i - 1, j - 1),
            c = key(i, j - 1),
            d = key(i - 1, j),
            e = key(i, j);
          b.indices.push(a, d, e, a, e, c);
        }
      }
    };
    const world = (q, o, y, c) => [q.x + q.n[0] * o, y, q.z + q.n[1] * o, c];
    const rows = 11;
    const face = (q, f) => {
      // Offset of the earth at depth f, 0 under the turf and 1 on the ground.
      const w = sat(q.k),
        hollow = -0.035 * sin(PI * min(1, f * 1.5)),
        fan =
          0.16 * f ** 1.7 + (0.09 + 0.42 * max(-0.2, fbm(q.x * 2.1 + 31, q.z * 2.1))) * smooth(f, 0.68, 1);
      const lumps =
          (land.fine ? 0.026 : 0.045) * fbm(q.x * 4.6 + f * 2.3, q.z * 4.6 - f * 3.1) +
          0.02 * noise(q.x * 13 + 5 * f, q.z * 13 + 9 * f) +
          0.022 *
            land.beds *
            smooth((f * 5.2 + 0.35 * noise(q.x * 1.1 - 7, q.z * 1.1)) % 1, 0.25, 0.6) *
            (1 - f),
        rill = -0.04 * smooth(noise(q.x * 3.9 + 17, q.z * 3.9), 0.3, 0.8) * sin(PI * f);
      return (
        sqrt(w) *
        (hollow +
          fan +
          (lumps + rill) * smooth(f, 0, 0.2) +
          0.05 * noise(q.x * 9 + 5, q.z * 9 + 23) * smooth(f, 0.8, 1))
      );
    };
    const turfRows = [
      [-0.12, 0, 1],
      [-0.05, 0.004, 1.04],
      [0.3, 0.004, 1.12],
      [0.72, -0.12, 1.16],
      [1, -0.42, 1.0],
      [1.02, -0.78, 0.72],
      [0.8, -1, 0.42],
      [0.1, -0.92, 0.24],
    ];
    // Turf lying down the bank takes the sun by the way it faces.
    const flank = (q, f) =>
      1 + sin(PI * min(1, f * 1.05)) * min(1, q.k * 2.2) * (q.n[0] * 0.36 + q.n[1] * 0.1 - 0.16);
    const turf = (q, j) => {
      const [o, y, shade] = turfRows[j],
        ruff = q.g * 0.018 * noise(q.x * 14 + j * 3, q.z * 14),
        at = o < 0 ? o : o * q.out + ruff * (j > 2 ? 1 : 0);
      const y0 =
        (o < 0 ? high(q, o) - 0.003 * (j === 0 ? 2 : 0) + 0.001 * j : q.top + 0.002) + q.lay + y * q.thick;
      if (o < 0 || !q.slip) return [at, y0, shade];
      // Where the bank is low, or has slipped, the turf lies down over it to the ground.
      const f = (j - 1) / (turfRows.length - 2),
        lie = face(q, 1) * (0.1 + 0.95 * f) + 0.03 * f,
        flat = low(q, lie);
      const soft =
        q.top + q.lay + 0.002 - (q.top + q.lay - flat + 0.01) * (0.35 * f + 0.65 * smooth(f, 0, 1));
      return [lerp(at, lie, q.slip), lerp(y0, soft, q.slip), shade];
    };
    sheet(1, turfRows.length, (q, j) => {
      const [o, y, shade] = turf(q, j),
        f = max(0, (j - 1) / (turfRows.length - 2)),
        daub = noise(q.x * 9 + j, q.z * 9);
      const c = times(
        mixed(q.near, mixed(soils[2], q.near, 0.45), (1 - q.g) * 0.3 * (1 - q.slip)),
        shade * (0.95 + 0.1 * daub) * (j < 5 ? light(q.x - q.n[0] * 0.03, q.z - q.n[1] * 0.03) : 1),
      );
      if (!f || !q.slip) return world(q, o, y, c);
      return world(
        q,
        o,
        y,
        mixed(c, times(mixed(q.near, q.foot, f), flank(q, f) * (0.94 + 0.12 * daub)), q.slip),
      );
    });
    const earth = (q, f, o) => {
      const h = low(q, o),
        y = lerp(q.top - 0.72 * q.thick, h - 0.006, f) - 0.05 * smooth(q.slip, 0.55, 0.95) * sat(q.k * 3);
      const bed = 0.5 + 0.5 * noise(q.x * 1.3 + 3, 5.5 * f + 0.6 * noise(q.x * 2 + 1, q.z * 2)),
        grit = 0.5 + 0.5 * noise(q.x * 21 + 7 * f, q.z * 21 + 17 * f);
      let c = mixed(soils[1], soils[2], smooth(bed, 0.2, 0.75));
      c = mixed(c, soils[3], 0.7 * smooth(bed + 0.4 * grit, 0.75, 1.1));
      c = mixed(c, soils[4], 0.35 * smooth(f, 0.72, 0.95));
      c = mixed(soils[0], c, smooth(f, 0.02, 0.3));
      // Thin partings between the beds, and cracks where it has dried.
      const part = abs(((f * 5.2 + 0.35 * noise(q.x * 1.1 - 7, q.z * 1.1)) % 1) - 0.5),
        crack = abs(noise(q.x * 5.3 + 2.2 * f, q.z * 5.3 + 40));
      return {
        y,
        c: times(
          c,
          (land.fine ? 0.9 + 0.16 * hash(q.x * 91 + f * 57, q.z * 91) : 0.82 + 0.26 * grit) *
            (1 - min(0.6, 0.34 * land.beds) * (1 - smooth(part, 0.02, 0.13)) * smooth(bed, 0.3, 0.6)) *
            (1 - 0.4 * (1 - smooth(crack, 0.01, 0.07)) * smooth(f, 0.15, 0.4)),
        ),
      };
    };
    sheet(
      0,
      rows,
      (q, j) => {
        const f = (j / (rows - 1)) ** 0.9,
          o = face(q, f),
          e = earth(q, f, o);
        return world(q, o, e.y, mixed(e.c, q.foot, (grassy(q.foot) > 0.3 ? 0.12 : 0.6) * smooth(f, 0.86, 1)));
      },
      (q) => q.slip < 0.97,
    );

    // Loose soil runs out over the grass in crumbs, not in a clean edge.
    const flake = (q, o, r, c) => {
      const b = batch(q, 1),
        x = q.x + q.n[0] * o,
        z = q.z + q.n[1] * o,
        y = low(q, o) + 0.0045,
        n = 5 + floor(rand(0, 3)),
        turn = rand(0, 6),
        ids = [];
      for (let i = 0; i < n; i++) {
        const a = turn + (i * 2 * PI) / n,
          k = r * rand(0.65, 1.2);
        ids.push(put(b, x + k * cos(a) * 1.25, y, z + k * sin(a) * 0.85, c));
      }
      for (let i = 2; i < n; i++) b.indices.push(ids[0], ids[i], ids[i - 1]);
    };
    const stone = (q, x, y, z, r, c, sink = 0.35) => {
      // A few flat faces cut from a ball, worn at the edges.
      const [corners, faces] = ball(r > 0.12 ? 2 : r > 0.045 ? 1 : 0),
        b = batch(q, 0),
        first = b.count,
        cuts = Array.from({ length: 7 }, () => {
          const v = new T.Vector3(rand(-1, 1), rand(-0.6, 1), rand(-1, 1)).normalize();
          return [v, rand(0.62, 0.86)];
        });
      const s = [rand(0.95, 1.4), rand(0.62, 0.9), rand(0.8, 1.1)],
        turn = rand(0, 6.3),
        v = new T.Vector3(),
        co = cos(turn),
        si = sin(turn);
      const pts = corners.map((q) => {
        v.set(...q);
        for (const [m, d] of cuts) {
          const e = v.dot(m) - d;
          if (e > 0) v.addScaledVector(m, -0.9 * e);
        }
        return [
          r * (v.x * s[0] * co - v.z * s[2] * si),
          r * (v.y * s[1] + sink - 0.35),
          r * (v.x * s[0] * si + v.z * s[2] * co),
        ];
      });
      const ns = pts.map(() => [0, 0, 0]);
      for (const f of faces) {
        const [A, B, C] = f.map((i) => pts[i]),
          u = B.map((k, j) => k - A[j]),
          w = C.map((k, j) => k - A[j]),
          n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        for (const i of f) for (let j = 0; j < 3; j++) ns[i][j] += n[j];
        b.indices.push(...f.map((i) => first + i));
      }
      pts.forEach((k, i) => {
        const l = hypot(...ns[i]) || 1;
        put(
          b,
          x + k[0],
          y + k[1],
          z + k[2],
          times(c, 0.82 + 0.3 * sat(k[1] / r + 0.4)),
          0,
          ns[i].map((e) => e / l),
        );
      });
    };
    const greys = land.stones.map((c) => rgb(color(c)));
    // Blades like those of the meadow. A hanging one bows out over the lip.
    const blade = (q, o, len, lean, fall, c, w = 0.026, side = 0, on) => {
      const b = batch(q, 6),
        t = [q.n[1], -q.n[0]],
        x = q.x + q.n[0] * o,
        z = q.z + q.n[1] * o,
        y =
          on ??
          (o < q.out
            ? high(q, min(0, o)) - (o > 0 ? 0.5 * q.thick * (o / max(0.01, q.out)) ** 2 : 0)
            : low(q, o));
      const dx = q.n[0] * lean + t[0] * side,
        dz = q.n[1] * lean + t[1] * side,
        r = hypot(dx, dz) || 1,
        ax = -dz / r,
        az = dx / r;
      const shade = times(c, 0.42),
        tip = times(c, rand(0.92, 1.42)),
        mid = mixed(tip, shade, 0.4),
        soft = fall > 0 ? 0 : 1,
        ids = [];
      const node = (u, k, tone, give) => {
        for (const s of k ? [-1, 1] : [0])
          ids.push(
            put(
              b,
              x + dx * len * u * (fall > 0 ? 1 - 0.25 * u : 0.35 + 0.65 * u) + s * ax * w * k * 0.5,
              y + len * (fall > 0 ? 0.5 * u * (1 - u) * 1.6 - fall * u * u : u * (1 - 0.22 * abs(lean) * u)),
              z + dz * len * u * (fall > 0 ? 1 - 0.25 * u : 0.35 + 0.65 * u) + s * az * w * k * 0.5,
              tone,
              give * soft,
              [0, 1, 0],
              y,
            ),
          );
      };
      if (fall <= 0) {
        node(0, 1, shade, 0);
        node(0.55, 0.8, mid, 0.4);
        node(1, 0, tip, 1);
        b.indices.push(ids[0], ids[1], ids[2], ids[2], ids[1], ids[3], ids[2], ids[3], ids[4]);
        return;
      }
      node(0, 1, shade, 0);
      node(0.4, 0.9, mixed(shade, mid, 0.75), 0.25);
      node(0.74, 0.6, mixed(mid, tip, 0.6), 0.6);
      node(1, 0, tip, 1);
      b.indices.push(
        ids[0],
        ids[1],
        ids[2],
        ids[2],
        ids[1],
        ids[3],
        ids[2],
        ids[3],
        ids[4],
        ids[4],
        ids[3],
        ids[5],
        ids[4],
        ids[5],
        ids[6],
      );
    };
    const total = cols.length,
      every = (perTile, f) => {
        const m = round(total * spacing * perTile);
        for (let i = 0; i < m; i++) {
          const q = cols[floor(rand(0, total))];
          if (q.k > 0.06) f(q, min(1, q.k));
        }
      };

    every(62, (q, k) => {
      if (rand() > q.g * (1 - 0.85 * q.bite) || rand() > 0.35 + 0.65 * k || rand() > 0.25 + 1.1 * q.clump)
        return;
      const long = lerp(0.05, 0.27, q.clump ** 1.6 * rand(0.35, 1)) * lerp(0.7, 1, k),
        c = times(
          tint(q.x - q.n[0] * 0.1, q.z - q.n[1] * 0.1),
          light(q.x - q.n[0] * 0.05, q.z - q.n[1] * 0.05) * rand(0.86, 1.1),
        );
      blade(
        q,
        rand(-0.03, q.out),
        long,
        rand(0.35, 0.75),
        rand(0.35, 1.05),
        c,
        rand(0.03, 0.05),
        rand(-0.4, 0.4),
      );
    });
    // On slipped turf the meadow simply goes on down.
    every(36, (q, k) => {
      if (rand() > q.g * q.slip) return;
      const f = rand(),
        j = 1 + f * (turfRows.length - 2.01),
        A = turf(q, floor(j)),
        B = turf(q, floor(j) + 1),
        o = lerp(A[0], B[0], j % 1),
        y = lerp(A[1], B[1], j % 1),
        c = times(mixed(q.near, grassy(q.foot) > 0.5 ? q.foot : q.near, f), flank(q, f) * rand(0.86, 1.1));
      for (let i = 0; i < 3; i++)
        blade(q, o, rand(0.07, 0.18), rand(-0.1, 0.8), 0, c, 0.034, rand(-0.6, 0.6), y);
    });
    every(22, (q, k) => {
      if (rand() > q.g * (1 - 0.6 * q.bite)) return;
      const o = rand(-0.2, 0.01),
        c = times(tint(q.x + q.n[0] * o, q.z + q.n[1] * o), light(q.x + q.n[0] * o, q.z + q.n[1] * o));
      for (let f = 0; f < 3; f++)
        blade(q, o, rand(0.08, 0.17 + 0.1 * q.clump), rand(-0.3, 0.6), 0, c, 0.034, rand(-0.6, 0.6));
    });
    every(15, (q, k) => {
      // Grass stands up before the earth in places and hides the foot; between
      // them the soil runs out bare.
      const g = grassy(q.foot),
        gather = smooth(noise(q.x * 1.25 + 60, q.z * 1.25), -0.15, 0.4);
      if (rand() > g * (0.12 + 0.88 * gather)) return;
      const o = face(q, 1) + rand(-0.09, 0.1),
        c = times(q.foot, rand(0.8, 1.02));
      for (let f = 0; f < 7; f++)
        blade(
          q,
          o + rand(-0.04, 0.04),
          rand(0.1, 0.17 + 0.19 * gather) * lerp(0.6, 1, k),
          rand(-0.2, 0.7),
          0,
          c,
          0.038,
          rand(-0.8, 0.8),
        );
    });
    // Everywhere else short blades grow over the end of the soil, and crumbs lie across it.
    every(22, (q, k) => {
      if (rand() > grassy(q.foot) * k) return;
      const o = face(q, 1) + rand(-0.07, 0.05),
        c = times(q.foot, rand(0.82, 1.04));
      for (let f = 0; f < 2; f++)
        blade(q, o + rand(-0.03, 0.03), rand(0.06, 0.13), rand(-0.1, 0.7), 0, c, 0.034, rand(-0.8, 0.8));
    });
    every(24, (q, k) => {
      const o = face(q, 1) + rand(-0.03, 0.09);
      flake(
        q,
        o,
        rand(0.018, 0.045) * lerp(0.6, 1, k),
        times(mixed(soils[1], soils[3], rand()), rand(0.8, 1.05)),
      );
    });
    // Where the turf comes down over the earth its edge is ragged too.
    every(40, (q, k) => {
      if (q.slip < 0.06 || q.slip > 0.97 || rand() > q.g) return;
      const f = rand(0.45, 1),
        A = turf(q, 1 + floor(f * (turfRows.length - 2))),
        c = times(mixed(q.near, grassy(q.foot) > 0.5 ? q.foot : q.near, f), flank(q, f) * rand(0.86, 1.1));
      blade(
        q,
        A[0],
        rand(0.08, 0.2),
        rand(0.3, 0.8),
        rand(0.3, 0.8),
        c,
        rand(0.028, 0.04),
        rand(-0.7, 0.7),
        A[1] + 0.01,
      );
    });
    every(9 * land.roots, (q, k) => {
      // Roots, thin and dark, out of the turf and back into the bank.
      if (rand() > (0.25 + 0.75 * q.g) * k) return;
      if (q.slip > 0.5) return;
      const b = batch(q, 0),
        i0 = cols.indexOf(q),
        len = rand(0.25, 0.8),
        drift = rand(-3, 3),
        w = rand(0.007, 0.014),
        c = mixed(rgb(color(0x4a3222)), rgb(color(0x9a7650)), rand()),
        n = 7,
        ids = [];
      for (let j = 0; j <= n; j++) {
        const u = j / n,
          f = 0.02 + len * u,
          m = cols[max(0, min(total - 1, round(i0 + drift * u * 2 + 1.4 * sin(u * 5 + drift))))],
          o = face(m, f) + 0.012 + 0.03 * sin(PI * u),
          y = earth(m, f, o).y,
          t = [m.n[1], -m.n[0]],
          r = w * (1 - 0.75 * u);
        for (const s of [-1, 1])
          ids.push(
            put(
              b,
              m.x + m.n[0] * o + s * t[0] * r,
              y,
              m.z + m.n[1] * o + s * t[1] * r,
              times(c, 0.7 + 0.5 * u),
              0,
              [m.n[0], 0.5, m.n[1]],
            ),
          );
        if (j) {
          const e = ids.length;
          b.indices.push(ids[e - 4], ids[e - 3], ids[e - 2], ids[e - 2], ids[e - 3], ids[e - 1]);
        }
      }
    });
    every(4.5 * land.many, (q, k) => {
      if (rand() > k * (0.35 + 0.65 * smooth(noise(q.x * 1.1 + 80, q.z * 1.1), -0.3, 0.4))) return;
      if (q.slip > 0.6) return;
      const f = rand(0.3, 0.92),
        r = 0.024 + 0.13 * rand() ** 3.2,
        o = face(q, f),
        e = earth(q, f, o);
      stone(
        q,
        q.x + q.n[0] * (o + 0.1 * r),
        e.y + 0.3 * r,
        q.z + q.n[1] * (o + 0.1 * r),
        r * lerp(0.6, 1, k),
        greys[floor(rand(0, greys.length))],
        0.35,
      );
    });
    // Now and then a big one, half in the bank.
    every(0.9 * land.many, (q, k) => {
      if (q.slip > 0.5) return;
      const f = rand(0.45, 0.95),
        r = (0.07 + 0.1 * rand() ** 2) * lerp(0.6, 1, k),
        o = face(q, f),
        e = earth(q, f, o);
      stone(
        q,
        q.x + q.n[0] * o,
        e.y + 0.25 * r,
        q.z + q.n[1] * o,
        r,
        greys[floor(rand(0, greys.length))],
        0.35,
      );
    });
    every(6, (q, k) => {
      const o = face(q, 1) + 0.02 + 0.3 * rand() ** 2,
        r = 0.014 + 0.036 * rand() ** 2.5;
      stone(
        q,
        q.x + q.n[0] * o,
        low(q, o) + 0.35 * r,
        q.z + q.n[1] * o,
        r,
        mixed(greys[floor(rand(0, greys.length))], soils[2], rand(0, 0.7)),
      );
    });
    every(26, (q, k) => {
      const o = face(q, 1) + 0.34 * rand() ** 1.6 - 0.03;
      flake(
        q,
        o,
        rand(0.016, 0.055) * k * (1.2 - 2 * max(0, o - 0.3)),
        mixed(times(mixed(soils[1], soils[3], rand()), rand(0.75, 1)), q.foot, rand(0.1, 0.6)),
      );
    });
    // On a trodden way the edge crumbles instead of growing over.
    every(24, (q, k) => {
      if (rand() < q.g) return;
      const o = rand(-0.16, 0);
      const b = batch(q, 1),
        x = q.x + q.n[0] * o,
        z = q.z + q.n[1] * o,
        r = rand(0.012, 0.035),
        y = high(q, o) + 0.006,
        c = times(mixed(q.near, soils[2], rand(0.2, 0.6)), rand(0.8, 1.05)),
        ids = [0, 1, 2, 3].map((i) =>
          put(b, x + r * cos(i * 1.57 + o * 40), y, z + r * sin(i * 1.57 + o * 40), c),
        );
      b.indices.push(ids[0], ids[2], ids[1], ids[0], ids[3], ids[2]);
    });
  }

  // Heights for the app: tiles that rise at all, (rate + 1)² corners each.
  function relief() {
    const tiles = [],
      bytes = [];
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        const own = [];
        for (let j = 0; j <= rate; j++)
          for (let i = 0; i <= rate; i++)
            own.push(round(255 * sat(height(x - 0.5 + i / rate, z - 0.5 + j / rate))));
        if (max(...own) < 1) continue;
        tiles.push(x + z * map.width);
        bytes.push(...own);
      }
    return { rate, tiles, heights: Buffer.from(bytes).toString("base64") };
  }
  return { lines, height, raise, relief, sample };
}
