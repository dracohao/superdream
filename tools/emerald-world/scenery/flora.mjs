// Trees, bushes, turf and roads in the manner of Littleroot, for any region.
//
// upgradeFlora() takes the finished brush of regionBrush.mjs and replaces
// tree, flower, boulder and terrain. It adds bush, fern, hedge and bank.
// Pigments, proportions and material numbers are in floraStyle.mjs, sheets in
// floraPaint.mjs, light in Flora.metal. This file only places and shapes.
// Layout calls in the map files keep their coordinates. Collision and warps
// live in the cartridge and are never read from here.
//
// Vertex channels (region.mjs writes them, Flora.metal reads them)
//   51 ground  normal = (road distance, 1, leaf mould)  uv = tiles / 10
//              w = open sky   color = tint of the turf, 1 is neutral
//   52 leaves  uv = sheet position + (opening order 0...7, 1 for petals)
//              w = open sky   normal = soft normal of the whole bough
//   53 wood    uv.x >= 0 bark, uv.x < 0 cut earth   w = open sky
//   54 blades  flowers and gravel too. w = give under a foot
import * as T from "three";
import { borderland, lifted, slopes } from "./floraEdge.mjs";
import {
  material,
  palettes,
  barks,
  blooms,
  crowns,
  turf,
  tallGrass,
  soil,
  chips,
  rocks,
  rootling,
  drifts,
} from "./floraStyle.mjs";
const { sin, cos, PI, hypot, min, max, floor, sqrt, abs, round, exp } = Math;
const tau = 2 * PI;
const sat = (k) => min(1, max(0, k));
const smooth = (x, a, b) => {
  const k = sat((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const lerp = (a, b, k) => a + (b - a) * k;
const color = (c) => new T.Color(c);
const V = (x, y, z) => new T.Vector3(x, y, z);

// Maps that use this style. Add a key and recompile it to convert a map.
// Empty until the new look is approved and Flora.metal is installed: these packs
// need it. FLORA_TRY=0.16,0.10 converts maps in a sandbox.
export const floraMaps = new Set(process.env.FLORA_TRY?.split(",") ?? []);

// Tree tiles of the shared outdoor tileset.
const treeTiles = new Set([
  0x1ce, 0x1cf, 0x1d4, 0x1d5, 0x1d6, 0x1d7, 0x1dc, 0x1dd, 0x1de, 0x1df, 0x1e4, 0x1e5, 0x1e6, 0x1e7, 0x206,
  0x207, 0x285,
]);

function dice(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r = (a = 0, b = 1) => a + (b - a) * next();
  r.pick = (list) => list[floor(next() * list.length)];
  return r;
}
function ramp(stops, k) {
  const t = sat(k) * (stops.length - 1),
    i = min(stops.length - 2, floor(t));
  return stops[i].clone().lerp(stops[i + 1], t - i);
}
// ---- cards ----------------------------------------------------------------
// A bent spray from `at` along `tip`. `soft` lights it with its whole bough.
function card(
  b,
  at,
  tip,
  side,
  size,
  tile,
  tint,
  ao,
  soft,
  { order = 0, petal = 0, bend = 0.16, wide = 1, rows = 2, root = 0.5 } = {},
) {
  const base = b.count,
    tx = tile % 4,
    ty = floor(tile / 4),
    out = V().crossVectors(side, tip).normalize();
  if (out.dot(soft) < 0) out.negate();
  for (let j = 0; j <= rows; j++) {
    const t = j / rows,
      lift = -bend * size * (t * t);
    for (const s of [-1, 1]) {
      const w = size * 0.5 * wide * s,
        l = size * t;
      const tone = root + (1.12 - root) * t;
      b.point(
        at.x + tip.x * l + side.x * w + out.x * lift,
        at.y + tip.y * l + side.y * w + out.y * lift,
        at.z + tip.z * l + side.z * w + out.z * lift,
        { r: tint.r * tone, g: tint.g * tone, b: tint.b * lerp(1, tone, 0.86) },
        ao * (0.62 + 0.38 * t),
        soft.x,
        soft.y,
        soft.z,
        (tx + 0.5 + s * 0.48) / 4 + order,
        (ty + 0.98 - 0.96 * t) / 4 + petal,
      );
    }
    if (j) {
      const k = base + 2 * j;
      b.indices.push(k - 2, k - 1, k, k - 1, k + 1, k);
    }
  }
}
// A tapered limb through control points [x, y, z, radius].
function limb(b, path, tint, { sides = 9, steps = 3, ao = () => 1, flare = 0, seed = 0 } = {}) {
  const curve = new T.CatmullRomCurve3(path.map((p) => V(p[0], p[1], p[2]))),
    n = (path.length - 1) * steps;
  let axis = V(0.3, 0, 1),
    along = 0,
    last = null;
  const base = b.count;
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      p = curve.getPoint(t),
      d = curve.getTangent(t),
      u = t * (path.length - 1),
      k = min(path.length - 2, floor(u));
    const r0 = lerp(path[k][3], path[k + 1][3], u - k);
    if (last) along += last.distanceTo(p);
    last = p;
    const x = V().crossVectors(axis, d).normalize(),
      z = V().crossVectors(d, x).normalize();
    axis = z.clone();
    const open = ao(p, t);
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * tau;
      const rib = 1 + 0.07 * sin(3 * a + 5 * t + seed) + 0.05 * sin(5 * a - 3 * t + seed);
      const foot = flare * exp(-p.y * 5.5) * (0.5 + 0.5 * sin(5 * a + seed)) ** 2;
      const r = r0 * rib * (1 + foot),
        nn = x.clone().multiplyScalar(cos(a)).addScaledVector(z, sin(a));
      b.point(
        p.x + nn.x * r,
        p.y + nn.y * r,
        p.z + nn.z * r,
        tint,
        open,
        nn.x,
        nn.y,
        nn.z,
        (j / sides) * max(0.3, r0 * 5),
        along,
      );
      if (i && j) {
        const q = base + i * (sides + 1) + j;
        b.indices.push(q, q - 1, q - sides - 2, q, q - sides - 2, q - sides - 1);
      }
    }
  }
}

// ---- trees ----------------------------------------------------------------
// Every canopy is a set of boughs. Sprays shingle the outside of each bough,
// a second sparse layer stands out from the silhouette, and dark sprays fill
// the inside. There is no solid core.
function canopy(leafs, rand, lobes, hues, { tiles, size, cover = 1, inner = 13, droop = 0.35 }) {
  const mid = V(),
    top = max(...lobes.map((l) => l.at.y + l.h)),
    low = min(...lobes.map((l) => l.at.y - l.h));
  lobes.forEach((l) => mid.addScaledVector(l.at, 1 / lobes.length));
  const inside = (p, skip) => {
    let k = 0;
    lobes.forEach((l, i) => {
      if (i === skip) return;
      const d = hypot((p.x - l.at.x) / l.r, (p.y - l.at.y) / l.h, (p.z - l.at.z) / l.r);
      k = max(k, smooth(1.12 - d, 0, 0.6));
    });
    return k;
  };
  lobes.forEach((l, li) => {
    const n = round(cover * 118 * l.r * (l.r + l.h)),
      phase = rand(0, tau),
      hue = rand(-0.09, 0.09);
    for (let i = 0; i < n; i++) {
      const y = 1 - 1.72 * ((i + rand()) / n),
        q = sqrt(max(0, 1 - y * y)),
        a = i * 2.39996 + phase;
      const wob = 1 + 0.13 * sin(3 * a + phase) + 0.09 * sin(5 * a + 4 * y - phase);
      const dir = V(q * cos(a), y, q * sin(a)),
        p = V(l.at.x + dir.x * l.r * wob, l.at.y + dir.y * l.h * wob, l.at.z + dir.z * l.r * wob);
      const deep = inside(p, li);
      if (deep > 0.62) continue;
      const proud = rand() < 0.27,
        up = dir.y;
      const swing = V(-sin(a), 0, cos(a)).multiplyScalar(rand(-0.75, 0.75));
      const tip = proud
        ? dir
            .clone()
            .multiplyScalar(1)
            .add(V(0, rand(-0.25, 0.4), 0))
            .addScaledVector(swing, 0.5)
            .normalize()
        : V(dir.x, -droop - 0.45 * up, dir.z)
            .multiplyScalar(0.62 + 0.4 * q)
            .addScaledVector(swing, 1)
            .add(V(rand(-0.4, 0.4) * abs(up), 0, rand(-0.4, 0.4) * abs(up)))
            .addScaledVector(dir, 0.3)
            .normalize();
      let side = V().crossVectors(dir, tip);
      if (side.lengthSq() < 0.02) side = V(-sin(a), 0, cos(a));
      side.normalize();
      if (proud) side.applyAxisAngle(tip, rand(-0.9, 0.9));
      const s = size * rand(0.76, 1.18) * (0.72 + (0.4 * l.r) / 0.6);
      p.addScaledVector(tip, -s * (proud ? 0.42 : 0.5)).addScaledVector(
        dir,
        proud ? -0.02 : rand(-0.09, 0.03),
      );
      const height = (p.y - low) / (top - low);
      const soft = dir
        .clone()
        .multiplyScalar(0.82)
        .addScaledVector(p.clone().sub(mid).normalize(), 0.42)
        .add(V(0, 0.16, 0))
        .add(V(rand(-0.16, 0.16), rand(-0.12, 0.12), rand(-0.16, 0.16)))
        .normalize();
      const ao = sat((0.46 + 0.34 * up + 0.34 * height) * (1 - 0.66 * deep) + (proud ? 0.08 : 0));
      const tone = 0.42 + 0.25 * up + 0.22 * height + hue + rand(-0.12, 0.14) + (proud ? 0.1 : 0);
      card(leafs, p, tip, side, s, rand.pick(tiles), ramp(hues, tone), ao, soft, {
        order: floor(rand(0, 8)),
        root: proud ? 0.62 : 0.55,
        bend: proud ? 0.05 : 0.2,
      });
    }
    for (let i = 0; i < (inner * l.r) / 0.6; i++) {
      const a = rand(0, tau),
        e = rand(-0.9, 0.7),
        dir = V(cos(a) * sqrt(1 - e * e), e, sin(a) * sqrt(1 - e * e)),
        k = rand(0.25, 0.66);
      const p = V(l.at.x + dir.x * l.r * k, l.at.y + dir.y * l.h * k, l.at.z + dir.z * l.r * k);
      const side = V(-sin(a), rand(-0.3, 0.3), cos(a)).normalize(),
        tip = V().crossVectors(side, dir).normalize();
      const s = l.r * rand(0.95, 1.25);
      card(
        leafs,
        p.addScaledVector(tip, -s / 2),
        tip,
        side,
        s,
        14,
        ramp(hues, 0.27 + rand(-0.05, 0.1)),
        0.26,
        dir,
        { order: floor(rand(0, 8)), rows: 1, bend: 0, root: 0.8 },
      );
    }
  });
}
function roots(wood, rand, r, tint, n = 5) {
  const turn = rand(0, tau);
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * tau + rand(-0.25, 0.25),
      l = r * rand(2.6, 4.4),
      c = cos(a),
      s = sin(a),
      c2 = cos(a + rand(-0.4, 0.4)),
      s2 = sin(a + 0.2);
    limb(
      wood,
      [
        [c * r * 0.3, r * 1.5, s * r * 0.3, r * 0.42],
        [c * r * 1.15, r * 0.42, s * r * 1.15, r * 0.36],
        [c2 * l * 0.7, 0.035, s2 * l * 0.7, r * 0.2],
        [c2 * l, -0.05, s2 * l, r * 0.07],
      ],
      tint,
      { sides: 6, steps: 2, ao: (p) => 0.5 + 0.4 * sat(p.y * 4), seed: i },
    );
  }
}
function broadleaf(Batch, seed, kind, detail) {
  const rand = dice(seed),
    wood = new Batch(material.wood, 0),
    leafs = new Batch(material.leaf, 0),
    hues = palettes[kind],
    bark = color(barks[kind]);
  const form = crowns[kind];
  const lean = [rand(-0.16, 0.16), rand(-0.12, 0.12)],
    g = form.girth,
    fork = [lean[0], form.fork, lean[1]];
  const shade = (p) => 0.86 - 0.62 * smooth(p.y, form.fork * 0.7, form.crown);
  limb(
    wood,
    [
      [0, -0.12, 0, g * 1.5],
      [0.02, 0.12, 0, g * 1.12],
      [lean[0] * 0.3 - 0.05, form.fork * 0.55, lean[1] * 0.4, g * 0.88],
      [...fork, g * 0.8],
    ],
    bark,
    { sides: 12, steps: 4, ao: shade, flare: 0.75, seed },
  );
  roots(wood, rand, g, bark);
  const lobes = [],
    turn = rand(0, tau);
  for (let i = 0; i < form.boughs; i++) {
    // Two uneven tiers and a crown. Gaps between them let the light in.
    const tier = i < form.boughs * 0.55 ? 0 : i < form.boughs - 1 ? 1 : 2,
      a = turn + i * 2.39996 + rand(-0.3, 0.3);
    const d = form.reach * [rand(0.86, 1.12), rand(0.42, 0.62), 0.08][tier],
      r = rand(...form.r) * [1, 0.98, 0.92][tier];
    const y =
      form.crown + [rand(-0.32, -0.06), rand(0.2, 0.42), 0.66][tier] * (kind === "zelkova" ? 1.32 : 1);
    lobes.push({ at: V(lean[0] + cos(a) * d, y, lean[1] + sin(a) * d), r, h: r * form.h });
  }
  lobes.forEach((l, i) => {
    const m = [lerp(fork[0], l.at.x, 0.5), lerp(fork[1], l.at.y, 0.36), lerp(fork[2], l.at.z, 0.5)];
    limb(
      wood,
      [
        [fork[0], fork[1] - 0.12, fork[2], g * 0.5],
        [...m, g * 0.36],
        [l.at.x, l.at.y - l.h * 0.2, l.at.z, g * 0.15],
      ],
      bark,
      { sides: 6, steps: 3, ao: shade, seed: i },
    );
  });
  // A close, enlarged tree gets more and smaller sprays.
  canopy(leafs, rand, lobes, hues, { ...form, size: form.size * detail, cover: form.cover / detail ** 2 });
  return [wood, leafs];
}
function cedar(Batch, seed) {
  const rand = dice(seed),
    wood = new Batch(material.wood, 0),
    leafs = new Batch(material.leaf, 0),
    hues = palettes.cedar,
    bark = color(barks.cedar),
    H = 3.15;
  limb(
    wood,
    [
      [0, -0.12, 0, 0.25],
      [0, 0.2, 0, 0.17],
      [0.03, 1.2, 0.02, 0.13],
      [0, 2.3, 0, 0.07],
      [0, H, 0, 0.012],
    ],
    bark,
    { sides: 10, steps: 3, flare: 0.6, seed, ao: (p) => 0.75 - 0.5 * smooth(p.y, 0.5, 1.1) },
  );
  roots(wood, rand, 0.15, bark, 4);
  const tiers = 9;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1),
      y = 0.72 + (H - 0.86) * t ** 0.92,
      reach = 1.14 * (1 - t) ** 0.8 + 0.16,
      n = round(lerp(11, 5, t)),
      turn = i * 1.1 + rand(0, 0.5);
    for (let k = 0; k < n; k++) {
      const a = turn + (k / n) * tau + rand(-0.17, 0.17),
        out = V(cos(a), 0, sin(a)),
        side = V(-sin(a), 0, cos(a)),
        L = reach * rand(0.82, 1.14);
      const steps = L > 0.62 ? 3 : 2;
      for (let j = 0; j < steps; j++) {
        // Each bough sweeps down and turns up at the end.
        const u = j / steps,
          size = lerp(0.5, 0.66, 1 - t) * rand(0.88, 1.14),
          slope = lerp(-0.05, -0.62, u) - 0.16 * (1 - t);
        const at = out
          .clone()
          .multiplyScalar(0.04 + L * u)
          .add(V(0, y - 0.32 * L * u * u - 0.05 * u, 0))
          .addScaledVector(side, rand(-0.07, 0.07));
        const tip = out
          .clone()
          .add(V(0, slope, 0))
          .addScaledVector(side, rand(-0.24, 0.24))
          .normalize();
        const flat = side
          .clone()
          .add(V(0, rand(-0.3, 0.3), 0))
          .normalize();
        const soft = out
          .clone()
          .multiplyScalar(0.72)
          .add(V(0, 0.56 + 0.2 * u, 0))
          .normalize();
        card(
          leafs,
          at,
          tip,
          flat,
          size,
          6 + (k % 2),
          ramp(hues, 0.32 + 0.36 * u + 0.2 * t + rand(-0.08, 0.12)),
          sat(0.36 + 0.5 * u + 0.22 * t),
          soft,
          { order: floor(rand(0, 8)), bend: 0.24, wide: 1.16, root: 0.6 },
        );
      }
    }
    // Dark boughs hold the inside of each skirt together.
    for (let k = 0; k < 5; k++) {
      const a = rand(0, tau),
        out = V(cos(a), -0.35, sin(a)).normalize(),
        side = V(-sin(a), 0, cos(a));
      card(
        leafs,
        V(0, y + 0.03, 0),
        out,
        side,
        reach * 0.94,
        6,
        ramp(hues, 0.24),
        0.26,
        V(cos(a), 0.4, sin(a)).normalize(),
        { order: floor(rand(0, 8)), rows: 1, wide: 1.4, root: 0.8 },
      );
    }
  }
  card(
    leafs,
    V(0, H - 0.3, 0),
    V(0.05, 1, 0).normalize(),
    V(1, 0, 0),
    0.44,
    6,
    ramp(hues, 0.7),
    0.95,
    V(0.3, 0.9, 0.2).normalize(),
    { bend: 0, wide: 0.7 },
  );
  card(
    leafs,
    V(0, H - 0.3, 0),
    V(-0.03, 1, 0.05).normalize(),
    V(0, 0, 1),
    0.44,
    7,
    ramp(hues, 0.7),
    0.95,
    V(0.3, 0.9, 0.2).normalize(),
    { bend: 0, wide: 0.7 },
  );
  return [wood, leafs];
}

// ---- undergrowth ----------------------------------------------------------
function shrub(Batch, seed, { bloom = null, hues = palettes.laurel, open = false, r = 0.44, h = 0.46 }) {
  const rand = dice(seed),
    leafs = new Batch(material.leaf, 0),
    lumps = [];
  const n = 4 + floor(rand(0, 2));
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + rand(-0.4, 0.4),
      d = i ? r * rand(0.5, 0.78) : 0,
      q = r * (i ? rand(0.46, 0.66) : 0.72);
    lumps.push({
      at: V(cos(a) * d, h * (i ? rand(0.34, 0.56) : 0.62), sin(a) * d * 0.86),
      r: q,
      h: q * 0.84,
    });
  }
  const top = max(...lumps.map((l) => l.at.y + l.h));
  lumps.forEach((l, li) => {
    const count = round(236 * l.r * (l.r + 0.1)) + 8,
      hue = rand(-0.08, 0.08);
    for (let i = 0; i < count; i++) {
      const y = 1 - 1.5 * ((i + rand()) / count),
        q = sqrt(max(0, 1 - y * y)),
        a = i * 2.39996 + li,
        dir = V(q * cos(a), y, q * sin(a));
      const p = V(l.at.x + dir.x * l.r, l.at.y + dir.y * l.h, l.at.z + dir.z * l.r);
      if (p.y < 0.03) continue;
      let deep = 0;
      lumps.forEach((m, j) => {
        if (j !== li)
          deep = max(deep, 1 - hypot((p.x - m.at.x) / m.r, (p.y - m.at.y) / m.h, (p.z - m.at.z) / m.r));
      });
      if (deep > 0.24) continue;
      const proud = rand() < 0.36,
        swing = V(-sin(a), rand(-0.3, 0.3), cos(a)).multiplyScalar(rand(-0.7, 0.7));
      const tip = (
        proud ? dir.clone().add(V(0, 0.42, 0)) : V(dir.x, 0.12 - 0.5 * y, dir.z).addScaledVector(dir, 0.42)
      )
        .add(swing)
        .normalize();
      const side = V()
        .crossVectors(dir, tip)
        .normalize()
        .applyAxisAngle(tip, proud ? rand(-0.9, 0.9) : rand(-0.3, 0.3));
      const s = rand(0.21, 0.33) * (proud ? 1.12 : 1),
        soft = dir
          .clone()
          .add(V(rand(-0.15, 0.15), 0.3, rand(-0.15, 0.15)))
          .normalize(),
        high = p.y / top;
      card(
        leafs,
        p.clone().addScaledVector(tip, -s * 0.5),
        tip,
        side,
        s,
        open ? rand.pick([4, 5, 9]) : rand.pick([0, 1, 2, 3, 8]),
        ramp(hues, 0.2 + 0.26 * y + 0.26 * high + hue + rand(-0.12, 0.16)),
        sat(0.2 + 0.68 * high + 0.14 * y),
        soft,
        { root: 0.55, bend: proud ? 0.08 : 0.2, order: floor(rand(0, 8)) },
      );
      if (bloom && y > -0.12 && rand() < 0.24) {
        const f = rand(0.15, 0.24),
          face = dir
            .clone()
            .add(V(rand(-0.3, 0.3), 0.35, rand(-0.3, 0.3)))
            .normalize(),
          u = V()
            .crossVectors(face, V(0.2, 0, 1))
            .normalize(),
          v = V().crossVectors(u, face).normalize();
        card(
          leafs,
          p
            .clone()
            .addScaledVector(face, rand(0.03, 0.09))
            .addScaledVector(v, -f / 2),
          v,
          u,
          f,
          12,
          rand.pick(bloom),
          sat(0.5 + 0.5 * high),
          face,
          { petal: 1, rows: 1, bend: 0.1, root: 0.9, order: floor(rand(0, 8)) },
        );
      }
    }
  });
  // Loose stems break the foot of the dome into the grass.
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4 + rand(-0.3, 0.3),
      d = r * rand(0.62, 1.04),
      tip = V(cos(a) * 0.9, rand(0.18, 0.75), sin(a) * 0.9).normalize(),
      side = V(-sin(a), 0, cos(a));
    card(
      leafs,
      V(cos(a) * d * 0.8, 0.0, sin(a) * d * 0.8),
      tip,
      side,
      rand(0.2, 0.34),
      rand.pick([4, 5, 2, 11]),
      ramp(hues, rand(0.18, 0.55)),
      0.44,
      V(cos(a) * 0.6, 0.8, sin(a) * 0.6).normalize(),
      { root: 0.4, bend: 0.3 },
    );
  }
  return [leafs];
}
function fernery(Batch, seed) {
  const rand = dice(seed),
    leafs = new Batch(material.leaf, 0);
  for (let i = 0; i < 19; i++) {
    const a = i * 2.39996 + rand(-0.4, 0.4),
      up = lerp(0.55, 1.7, i / 19) + rand(-0.2, 0.2),
      out = V(cos(a), 0, sin(a)),
      side = V(-sin(a), rand(-0.12, 0.12), cos(a)).normalize();
    const tip = V(out.x, up, out.z).normalize(),
      soft = V(out.x * 0.5, 0.85, out.z * 0.5).normalize();
    card(
      leafs,
      V(rand(-0.05, 0.05), 0, rand(-0.05, 0.05)),
      tip,
      side,
      rand(0.36, 0.6),
      10,
      ramp(palettes.fern, 0.42 + 0.34 * (i / 19) + rand(-0.14, 0.14)),
      0.84,
      soft,
      { rows: 4, bend: 0.6 - 0.16 * (i / 19), wide: 0.8, root: 0.42, order: i % 8 },
    );
  }
  return [leafs];
}
function reeds(Batch, seed) {
  const rand = dice(seed),
    leafs = new Batch(material.leaf, 0);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996,
      side = V(cos(a), 0, sin(a)),
      lean = V(-sin(a) * 0.3 + rand(-0.2, 0.2), 1, cos(a) * 0.3 + rand(-0.2, 0.2)).normalize();
    card(
      leafs,
      V(rand(-0.13, 0.13), -0.02, rand(-0.13, 0.13)),
      lean,
      side,
      rand(0.34, 0.52),
      i % 3 ? 15 : 11,
      ramp(palettes.fern, rand(0.3, 0.72)),
      0.8,
      V(side.z * 0.3, 0.9, 0.2).normalize(),
      { rows: 2, bend: 0.2, root: 0.36 },
    );
  }
  return [leafs];
}
export function treeModel(Batch, kind, seed, detail = 1) {
  return kind === "cedar" ? cedar(Batch, seed) : broadleaf(Batch, seed, kind, detail);
}
export function plantModel(Batch, kind, seed) {
  if (kind === "fern") return fernery(Batch, seed);
  if (kind === "reeds") return reeds(Batch, seed);
  if (blooms[kind]) return shrub(Batch, seed, { bloom: blooms[kind], hues: palettes.laurel });
  return kind === "box"
    ? shrub(Batch, seed, { open: true, hues: palettes.camphor, r: 0.4, h: 0.4 })
    : shrub(Batch, seed, {});
}

// ---- a region -------------------------------------------------------------
export function upgradeFlora(brush, { batch, instance, Batch }, paths) {
  const { map, root } = brush,
    { width, height } = map;
  const rand = dice(90113 + map.group * 7919 + map.number * 104729);
  const trunks = [],
    plants = [],
    banks = [],
    signs = [];
  const old = { sign: brush.sign };
  const linked = { south: false, north: false, west: false, east: false };
  for (const c of map.connections) linked[["", "south", "north", "west", "east"][c.direction]] = true;

  // Shape and age vary with the spot, not with call order.
  function tree(x, z, size = 1, kind) {
    const pick = dice(round(x * 97) * 1009 + round(z * 89) * 9176 + map.number * 13);
    for (let i = 0; i < 4; i++) pick();
    const s = 0.74 + 0.3 * smooth(size, 0.3, 1.45);
    const chance = pick();
    kind ??=
      size < 0.6
        ? "zelkova"
        : chance < 0.36
          ? "oak"
          : chance < 0.6
            ? "camphor"
            : chance < 0.79
              ? "zelkova"
              : "cedar";
    const form = 1 + floor(pick(0, kind === "cedar" ? 2 : 3));
    trunks.push([x, z, s]);
    instance(
      kind + form,
      () => treeModel(Batch, kind, 311 * form + kind.length * 71),
      x,
      z,
      pick(0, tau),
      s * pick(0.93, 1.07),
    );
  }
  function bush(x, z, size = 1, kind) {
    kind ??= rand.pick(["laurel", "laurel", "box", "rose", "white", "violet", "fern", "fern"]);
    const form = 1 + floor(rand(0, 2));
    plants.push([x, z, 0.42 * size]);
    instance(
      "bush:" + kind + form,
      () => plantModel(Batch, kind, 577 * form + kind.length * 37 + kind.charCodeAt(0)),
      x,
      z,
      rand(0, tau),
      size,
    );
  }
  const fern = (x, z, size = 1) => bush(x, z, size, "fern");
  function hedge(x, z, u, v) {
    const n = max(1, round(hypot(u - x, v - z) / 0.62));
    for (let i = 0; i <= n; i++)
      bush(
        lerp(x, u, i / n) + rand(-0.1, 0.1),
        lerp(z, v, i / n) + rand(-0.1, 0.1),
        rand(0.82, 1.12),
        rand() < 0.7 ? "laurel" : rand.pick(["rose", "white"]),
      );
  }
  // Small stones only. The ones a map scatters round a trunk become mixed
  // undergrowth with a few half sunk rocks.
  function boulder(x, z, size = 0.3) {
    if (rand() > 0.3) return bush(x, z, min(1, 0.52 + size * 1.1), rand() < 0.5 ? "fern" : undefined);
    const b = batch(x, z, material.wood),
      base = b.count,
      r = min(0.3, size * 0.62),
      turn = rand(0, tau),
      c = rand.pick(rocks);
    const g = new T.IcosahedronGeometry(1, 2),
      a = g.attributes.position,
      p = V();
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i);
      const k = 1 + 0.16 * sin(p.x * 2.7 + turn) * cos(p.z * 3.1) - 0.1 * abs(sin(p.y * 3 + p.x * 2));
      const X = p.x * r * k * 1.1,
        Y = p.y * r * k * 0.68,
        Z = p.z * r * k * 0.86,
        n = p.clone().normalize();
      b.point(
        x + X * cos(turn) - Z * sin(turn),
        Y + 0.03,
        z + X * sin(turn) + Z * cos(turn),
        c,
        0.42 + 0.58 * sat(0.5 + n.y),
        n.x * cos(turn) - n.z * sin(turn),
        n.y,
        n.x * sin(turn) + n.z * cos(turn),
        -0.2 - p.x * 0.3,
        p.y * 0.2 + p.z * 0.1,
      );
    }
    for (let i = 0; i < a.count; i++) b.indices.push(base + i);
  }
  const petals = new Map();
  function flower(x, z, c = 0xffecbb, y0 = 0, tall = 1) {
    if (!petals.has(c)) petals.set(c, color(c));
    const b = batch(x, z, material.blade),
      tint = petals.get(c),
      stem = turf.stalk[1],
      dark = turf.stalk[0],
      h = rand(0.1, 0.23) * tall,
      r = rand(0.042, 0.07);
    const lx = rand(-0.05, 0.05),
      lz = rand(-0.05, 0.03),
      k = b.count,
      turn = rand(0, tau);
    b.point(x - 0.008, y0, z, dark);
    b.point(x + 0.008, y0, z, dark);
    b.point(x + lx, y0 + h, z + lz, stem, 0.6);
    b.indices.push(k, k + 1, k + 2);
    const m = b.count,
      cx = x + lx,
      cz = z + lz,
      cy = y0 + h;
    b.point(cx, cy + 0.012, cz, color(0xf7a51e), 0.6);
    for (let i = 0; i < 5; i++) {
      const a = turn + i * 1.25664,
        q = b.count,
        lum = 0.86 + 0.2 * cos(a - 0.3);
      const at = (d, w, up, l) =>
        b.point(
          cx + r * (d * cos(a) - w * sin(a)),
          cy + up,
          cz + r * (d * sin(a) + w * cos(a)),
          { r: tint.r * l, g: tint.g * l, b: tint.b * l },
          0.6,
        );
      at(0.16, 0, 0.004, lum * 0.72);
      at(0.66, 0.4, 0.012, lum);
      at(1.06, 0, 0.004, lum * 1.05);
      at(0.66, -0.4, 0.012, lum * 0.94);
      b.indices.push(q, q + 1, q + 2, q, q + 2, q + 3, m, q + 1, q + 3);
    }
  }

  // ---- jump-down banks ----
  // A turf ramp behind, a broken grass lip, and a cut face of soil and roots.
  // All of it stays inside the solid row of tiles z.
  const lipAt = (x, s) => 0.14 + 0.075 * sin(x * 2.3 + s) + 0.045 * sin(x * 6.1 + 2 * s);
  function bankAt(x, z) {
    let y = 0;
    for (const b of banks) {
      if (z < b.z - 0.5 || z > b.z + lipAt(x, b.s) + 0.02) continue;
      y = max(y, b.top(x) * smooth(z, b.z - 0.62, b.z + 0.06));
    }
    return y;
  }
  function bank(x0, x1, z) {
    const s = rand(0, 6),
      a = x0 - 0.5,
      e = x1 + 0.5;
    const top = (x) =>
      (0.43 + 0.04 * sin(x * 1.9 + s) + 0.022 * sin(x * 5.3)) *
      smooth(x, a - 0.02, a + 0.5) *
      smooth(-x, -e - 0.02, -e + 0.5);
    banks.push({ z, s, top, a, e });
  }
  function drawBank({ z, s, top, a, e }, tintAt) {
    const n = round((e - a) * 12);
    for (let i = 0; i < n; i++) {
      const xa = lerp(a, e, i / n),
        xb = lerp(a, e, (i + 1) / n),
        g = batch((xa + xb) / 2, z, material.ground),
        f = batch((xa + xb) / 2, z, material.wood),
        k = g.count,
        q = f.count;
      const rows = 7,
        cuts = 5;
      for (const x of [xa, xb])
        for (let j = 0; j <= rows; j++) {
          const lip = z + lipAt(x, s),
            v = lerp(z - 0.5, lip, j / rows),
            y = top(x) * smooth(v, z - 0.62, z + 0.06) - (j === rows ? 0.02 : 0),
            t = tintAt(x, v),
            k1 = 1 + 0.12 * (j / rows);
          g.point(
            x,
            y,
            v,
            { r: t.r * k1, g: t.g * k1, b: t.b * k1 },
            1,
            min(
              0.98,
              lerp(
                roadAt(x, v),
                0.9,
                smooth(j / rows + 0.16 * sin(x * 6.3 + s) + 0.08 * sin(x * 17), 0.1, 1.15),
              ),
            ),
            1,
            0.12,
            x / 10,
            v / 10,
          );
        }
      for (let j = 1; j <= rows; j++) {
        const p = k + j,
          d = rows + 1;
        g.indices.push(p - 1, p, p + d, p - 1, p + d, p + d - 1);
      }
      for (const x of [xa, xb])
        for (let j = 0; j <= cuts; j++) {
          const t = j / cuts,
            h = top(x),
            rough = 0.026 * sin(x * 13 + t * 7) + 0.02 * sin(x * 29 - t * 5);
          const under = 0.045 * sin(PI * sat(t * 1.6)),
            v = z + lipAt(x, s) - 0.005 - under + 0.23 * t ** 1.4 + rough * sin(PI * t);
          f.point(
            x,
            h * (1 - t) - 0.012 * t,
            v,
            ramp(soil, 0.2 + 0.62 * t + 0.16 * sin(x * 4 + 6 * t)),
            0.34 + 0.6 * smooth(t, 0.05, 0.6) - 0.22 * smooth(t, 0.8, 1),
            0.16 * sin(x * 9),
            0.28 + 0.5 * t,
            0.86,
            -1 - (x - a) * 1.1,
            t * 0.36,
          );
        }
      for (let j = 1; j <= cuts; j++) {
        const p = q + j,
          d = cuts + 1;
        f.indices.push(p - 1, p, p + d, p - 1, p + d, p + d - 1);
      }
    }
    // Roots, pebbles and hanging grass along the edge.
    for (let x = a + 0.3; x < e - 0.3; x += rand(0.16, 0.42)) {
      const h = top(x),
        v = z + lipAt(x, s);
      if (rand() < 0.45) {
        const r = rand(0.02, 0.05);
        chip(x, h * rand(0.12, 0.6), v + 0.05 + rand(0, 0.05), r, 0.8);
      }
      if (rand() < 0.22) {
        const f = batch(x, z, material.wood),
          w = rand(-0.12, 0.12);
        limb(
          f,
          [
            [x, h * 0.8, v - 0.05, 0.02],
            [x + w * 0.4, h * 0.55, v + 0.03, 0.016],
            [x + w, h * 0.12, v + 0.12, 0.007],
          ],
          rootling,
          { sides: 5, steps: 2, ao: () => 0.7 },
        );
      }
    }
    for (let x = a + 0.1; x < e - 0.1; x += 0.021) {
      const h = top(x);
      if (h < 0.1) continue;
      // Clumps with bare soil between them, not an even fringe.
      const clump = smooth(sin(x * 5.7 + s) + 0.7 * sin(x * 13.1 - s) + 0.4 * sin(x * 31), -0.7, 1.2);
      if (rand() > 0.25 + clump) continue;
      const v = z + lipAt(x, s) - rand(0, 0.05),
        t = tintAt(x, v);
      hang(x + rand(-0.02, 0.02), h - 0.012, v, rand(0.03, 0.07) + 0.17 * clump * rand(0.4, 1), t);
    }
  }

  // ---- blades ----
  const flowAt = (x, z) =>
    0.48 * sin(z * 1.6 + x + sin(x * 3)) + 0.37 * cos(x * 2.7 - z * 2.15) + 0.18 * sin(x * 9 + z * 7);
  function blade(b, x, y, z, angle, l, w, dx, dz, dark, mid, tip, flex = 1) {
    const c = cos(angle) * w,
      s = sin(angle) * w,
      k = b.count;
    b.point(x - s, y, z + c, dark);
    b.point(x + s, y, z - c, dark);
    b.point(x + 0.36 * dx - s * 0.68, y + l * 0.66, z + 0.36 * dz + c * 0.68, mid, 0.3 * flex);
    b.point(x + 0.36 * dx + s * 0.68, y + l * 0.66, z + 0.36 * dz - c * 0.68, mid, 0.3 * flex);
    b.point(x + dx, y + l, z + dz, tip, flex);
    b.indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4);
  }
  const mixc = (a, b, k, t, m = 1) => ({
    r: lerp(a[0], b[0], k) * t.r * m,
    g: lerp(a[1], b[1], k) * t.g * m,
    b: lerp(a[2], b[2], k) * t.b * m,
  });
  function tuft(x, y, z, size, gold, t, ao, flow, blades = 4) {
    const b = batch(x, z, material.blade),
      dark = mixc(turf.root[0], turf.root[1], gold, t, 0.5 + 0.5 * ao),
      mid = mixc(turf.stem[0], turf.stem[1], gold, t, 0.45 + 0.55 * ao),
      tip = mixc(turf.tip[0], turf.tip[1], gold, t, 0.4 + 0.6 * ao);
    for (let k = 0; k < blades; k++) {
      const a = k * 2.4 + rand(0, 1),
        l = size * rand(0.59, 1.16),
        w = rand(0.012, 0.027);
      blade(
        b,
        x + rand(-0.03, 0.03),
        y - 0.008,
        z + rand(-0.03, 0.03),
        a,
        l,
        w,
        l * (0.74 * cos(a) + 0.24 + 0.25 * flow),
        l * (0.7 * sin(a) - 0.16),
        dark,
        mid,
        tip,
      );
    }
  }
  function hang(x, y, z, l, t) {
    const b = batch(x, z, material.blade),
      k = b.count,
      w = rand(0.012, 0.024),
      lean = rand(-0.05, 0.05),
      gold = rand(0.2, 0.9),
      over = rand(0.03, 0.09);
    const mid = mixc(turf.stem[0], turf.stem[1], gold, t, 1.05),
      tip = mixc(turf.tip[0], turf.tip[1], gold, t);
    b.point(x - w, y, z - 0.05, mid);
    b.point(x + w, y, z - 0.05, mid);
    b.point(x - w * 0.8 + lean * 0.4, y + 0.02, z + over * 0.5, mid);
    b.point(x + w * 0.8 + lean * 0.4, y + 0.02, z + over * 0.5, tip);
    b.point(x + lean, y - l, z + over + 0.03, tip);
    b.indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4);
  }
  function chip(x, y, z, r, lum = 1) {
    // Littleroot's half buried gravel, three rings and a flat crown.
    const b = batch(x, z, material.blade),
      c = rand.pick(chips),
      turn = rand(0, tau),
      ratio = rand(0.5, 0.9),
      base = b.count,
      m = 6;
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < m; k++) {
        const a = (k / m) * tau,
          R = r * [1, 0.87, 0.52][j] * (1 + 0.15 * sin(a * 3 + x * 13)),
          dx = R * cos(a),
          dz = R * ratio * sin(a),
          l = lum * (0.46 + 0.3 * j) * (1 + 0.22 * cos(a + turn));
        b.point(
          x + dx * cos(turn) - dz * sin(turn),
          y + [-0.007, r * 0.26, r * 0.36][j],
          z + dz * cos(turn) + dx * sin(turn),
          { r: c.r * l, g: c.g * l, b: c.b * l },
        );
        const u = base + j * m + k,
          v = base + j * m + ((k + 1) % m);
        if (j) b.indices.push(u - m, u, v, u - m, v, v - m);
        if (j === 2 && k > 0 && k < m - 1) b.indices.push(base + 2 * m, v, u);
      }
  }

  // ---- fields shared by the ground and everything that grows on it ----
  // A road that stops at a join runs on under the next map, so its worn rim
  // does not close across the border.
  const runs = [];
  function extend() {
    for (const p of paths)
      for (const [x, z, a, b] of [
        [p.x, p.z, -p.a, -p.b],
        [p.x + p.a, p.z + p.b, p.a, p.b],
      ]) {
        const l = hypot(a, b) || 1;
        // One that leaves by an edge without a neighbour goes on into the wood.
        const out = (u, v) => max(-0.5 - u, u - width + 0.5, -0.5 - v, v - height + 0.5);
        if (out(x, z) > -0.9 && out(x + a / l, z + b / l) > out(x, z) + 0.5 && rimAt(x, z) > 0.9) {
          runs.push({ ...p, x, z, a: (13 * a) / l, b: (13 * b) / l });
          continue;
        }
        if (rimAt(x, z) > 0.9 || rimAt(x + a / l, z + b / l) > rimAt(x, z) - 0.5) continue;
        runs.push({ ...p, x, z, a: (3 * a) / l, b: (3 * b) / l });
      }
  }
  function roadAt(x, z) {
    // Every road crosses a join at the same width.
    const join = smooth(rimAt(x, z), 0, 2.4);
    let d = 9;
    for (const list of [paths, runs])
      for (const p of list) {
        const t = sat(((x - p.x) * p.a + (z - p.z) * p.b) / (p.a * p.a + p.b * p.b || 1));
        d = min(d, hypot(x - p.x - p.a * t, z - p.z - p.b * t) - lerp(0.9, p.radius, join));
      }
    return d + join * (0.085 * sin(x * 6 + z * 4) + 0.05 * cos(z * 8.3 - x * 5.1));
  }
  const rimAt = (x, z) =>
    min(
      linked.west ? x + 0.5 : 9,
      linked.east ? width - 0.5 - x : 9,
      linked.north ? z + 0.5 : 9,
      linked.south ? height - 0.5 - z : 9,
    );
  function openAt(x, z) {
    let ao = 1,
      mould = 0;
    for (const [u, v, s] of trunks) {
      const d = hypot(x - u, z - v);
      if (d > 2.4) continue;
      ao *= 1 - 0.5 * exp(-((d / (0.42 * s)) ** 2)) - 0.2 * exp(-((d / (1.15 * s)) ** 2));
      mould = max(mould, exp(-((d / (1.02 * s)) ** 2)));
    }
    for (const [u, v, r] of plants) {
      const d = hypot(x - u, z - v) / r;
      if (d < 2.2) ao *= 1 - 0.44 * exp(-d * d);
    }
    for (const [u, v] of brush.buildings) {
      const d = hypot(max(0, abs(x - u - 0.36) - 1.82), max(0, abs(z - v + 1.13) - 1.47));
      if (d < 1) ao *= 0.42 + 0.58 * smooth(d, 0, 0.7);
    }
    for (const b of banks)
      if (x > b.a && x < b.e && z > b.z + 0.1 && z < b.z + 1.1)
        ao *= 1 - 0.42 * exp(-(((z - b.z - 0.36) / 0.24) ** 2)) * sat(b.top(x) * 3);
    // Neighbours do not know this map's trees, so meet them in open light.
    const rim = smooth(rimAt(x, z), 0, 1.4);
    return [lerp(1, ao, rim), mould * rim];
  }
  // Broad drifts of warmer and cooler turf, neutral at the joins between maps.
  function tintAt(x, z) {
    const rim = smooth(rimAt(x, z), 0, 3);
    const q =
        rim *
        (0.5 * sin(x * 0.61 + 1.3 * sin(z * 0.37)) * cos(z * 0.53 - 0.8 * sin(x * 0.29)) +
          0.3 * sin(x * 1.7 + z * 1.3)),
      h = rim * 0.4 * sin(x * 0.33 - z * 0.47 + 2);
    return { r: 1 + 0.17 * q + 0.1 * h, g: 1 + 0.06 * q, b: 1 - 0.12 * q - 0.12 * h };
  }

  // ---- the outer wood ----
  function clearOf(x, z, list, r) {
    return !list.some(([u, v, s]) => hypot(x - u, z - v) < r * (s ?? 1));
  }
  function enclose() {
    // Fill the tree tiles a map left open, then carry the wood past any edge
    // without a neighbour.
    const isTree = (x, z) =>
      x >= 0 && z >= 0 && x < width && z < height && map.solid(x, z) && treeTiles.has(map.tile(x, z));
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (!isTree(x, z)) continue;
        if (
          isTree(x + 1, z) &&
          isTree(x, z + 1) &&
          isTree(x + 1, z + 1) &&
          clearOf(x + 0.5, z + 0.5, trunks, 1.62)
        )
          tree(x + rand(0.36, 0.64), z + rand(0.4, 0.62), rand(0.7, 1.2));
      }
    for (let z = 0; z < height; z++)
      for (let x = 0; x < width; x++) {
        if (!isTree(x, z)) continue;
        const edge = !isTree(x, z + 1) || !isTree(x + 1, z) || !isTree(x - 1, z),
          tries = edge ? 3 : 1;
        for (let i = 0; i < tries; i++) {
          const u = x + rand(-0.34, 0.34),
            v = z + rand(-0.3, 0.3);
          if (
            clearOf(u, v, trunks, 0.34) &&
            clearOf(
              u,
              v,
              plants.map(([a, b, r]) => [a, b, r / 0.42]),
              0.42,
            )
          )
            bush(u, v, rand(0.56, 1));
        }
      }
    land = borderland(map, root, T);
    for (const { x, z, d, kind, step, scale } of land.woods(rand, (u, v) => roadAt(u, v) > 1.3)) {
      if (!clearOf(x, z, trunks, 1.5)) continue;
      if (kind === "stone" || kind === "shrub") {
        if (!step) bush(x, z, scale);
        continue;
      }
      if (step) hillTree(x, z, step, scale, d, kind);
      else tree(x, z, scale);
      if (!step && rand() < 0.6) {
        const u = x + rand(-0.9, 0.9),
          v = z + rand(-0.9, 0.9);
        if (land.mine(u, v) && abs(land.lie(u, v)) < 0.2) bush(u, v, rand(0.6, 1));
      }
    }
  }
  let land;
  // A tree on the slopes beyond the map, at one of a few stored heights.
  function hillTree(x, z, step, scale, d, shape) {
    const pick = dice(round(x * 97) * 1009 + round(z * 89) * 9176 + map.number * 13);
    for (let i = 0; i < 4; i++) pick();
    const kind = shape === "tall" ? "cedar" : pick() < 0.55 ? "camphor" : "oak";
    if (d < 9) trunks.push([x, z, 0.9]);
    instance(
      "hill:" + kind + step,
      () => lifted(treeModel(Batch, kind, 911 + kind.length * 71, 1.45), step),
      x,
      z,
      pick(0, tau),
      scale,
    );
  }
  function ground(g, lx, y, lz, u, v, n) {
    const d = land.away(u, v),
      [ao, mould] = d < 9 ? openAt(u, v) : [1, 0],
      t = tintAt(u, v),
      k = ao * (0.72 + 0.28 * n.y + 0.2 * n.x);
    g.point(
      lx,
      y,
      lz,
      { r: t.r * k, g: t.g * k, b: t.b * k },
      1,
      min(1, max(-1, roadAt(u, v))),
      1,
      mould * 0.98,
      u / 10,
      v / 10,
    );
  }
  function terrain() {
    extend();
    enclose();
    slopes(land, { instance, Batch, material: material.ground, point: ground });
    for (const b of banks) drawBank(b, tintAt);
    for (let z = -4; z < height + 4; z++)
      for (let x = -4; x < width + 4; x++) {
        const apron = x < 0 || z < 0 || x >= width || z >= height;
        const wet = !apron && map.water(x, z),
          g = batch(x, z, wet ? 1 : material.ground),
          N = wet ? 1 : 6,
          base = g.count,
          drop = wet ? -0.068 : 0;
        const field = [];
        if (!apron)
          for (let j = 0; j <= N; j++)
            for (let i = 0; i <= N; i++) {
              const u = x + i / N - 0.5,
                v = z + j / N - 0.5,
                road = roadAt(u, v),
                [ao, mould] = openAt(u, v),
                t = tintAt(u, v);
              field.push([road, ao, mould]);
              if (wet) g.point(u, drop, v, color(0x369caa));
              else g.point(u, drop, v, t, ao, min(1, max(-1, road)), 1, mould * 0.98, u / 10, v / 10);
              if (i && j) {
                const m = base + j * (N + 1) + i;
                g.indices.push(m, m - 1, m - N - 2, m, m - N - 2, m - N - 1);
              }
            }
        if (wet) continue;
        if (apron && (!land.mine(x, z) || land.taken(x, z) || land.wet(x, z))) continue;
        const tall = !apron && map.tile(x, z) === 13,
          wooded = apron || (map.solid(x, z) && treeTiles.has(map.tile(x, z)));
        const tries = tall ? 30 : wooded ? 24 : 62;
        for (let i = 0; i < tries; i++) {
          const u = x + rand(-0.5, 0.5),
            v = z + rand(-0.5, 0.5),
            d = max(roadAt(u, v), 3.4 * bankAt(u, v) - 0.55),
            flow = flowAt(u, v);
          if (d < rand(-0.07, 0.13)) {
            // Gravel gathers along the rim and thins out toward the middle.
            if (!apron && rand() < (d > -0.24 ? 0.5 : 0.07))
              chip(u, 0, v, (0.016 + 0.07 * rand() ** 3) * (d < -0.24 ? 0.6 : 1));
            continue;
          }
          const y = bankAt(u, v) + (apron ? land.lie(u, v) : 0),
            [ao, mould] = openAt(u, v),
            t = tintAt(u, v);
          if (mould > 0.52 && rand() < 0.62) continue;
          const gold = sat(0.41 + 0.43 * flow + rand(0, 0.25) - 0.2 * mould);
          if (!tall && flow < -0.14 && rand() < 0.66) continue;
          tuft(
            u,
            y,
            v,
            (0.08 + 0.17 * rand()) * (1 + 0.46 * flow) * min(1, 0.4 + 2.6 * max(0, d)),
            gold,
            t,
            ao,
            flow,
          );
        }
        if (tall)
          for (let i = 0; i < 17; i++) {
            // Encounter grass: separate knee-high stools with arching blades.
            const u = x - 0.5 + ((i % 4) + rand(-0.15, 1.15)) / 4,
              v = z - 0.5 + ((floor(i / 4) % 4) + rand(-0.2, 1.1)) / 4,
              b = batch(u, v, material.blade),
              t = tintAt(u, v),
              warm = rand(0.1, 0.75);
            const dark = mixc(tallGrass.root[0], tallGrass.root[1], warm, t),
              mid = mixc(tallGrass.stem[0], tallGrass.stem[1], warm, t),
              tip = mixc(tallGrass.tip[0], tallGrass.tip[1], warm, t);
            for (let k = 0; k < 8; k++) {
              const a = k * 0.785 + rand(-0.3, 0.3),
                l = rand(0.32, 0.56),
                out = l * rand(0.3, 0.72);
              blade(
                b,
                u + 0.035 * cos(a),
                -0.01,
                v + 0.035 * sin(a),
                a,
                l,
                rand(0.022, 0.04),
                out * cos(a) + 0.04,
                out * sin(a) - 0.03,
                dark,
                mid,
                tip,
              );
            }
          }
      }
    // Flowers come in drifts of one or two colours, thickest at the heart.
    const area = width * height;
    for (let i = 0; i < area * 0.075; i++) {
      const cx = rand(-0.4, width - 0.6),
        cz = rand(-0.4, height - 0.6),
        a = rand.pick(drifts),
        c = rand.pick(drifts),
        n = round(rand(5, 17)),
        r = rand(0.22, 0.62);
      for (let k = 0; k < n; k++) {
        const q = rand(0, tau),
          d = r * rand() ** 0.8,
          u = cx + d * cos(q) * 1.3,
          v = cz + d * sin(q),
          tx = round(u),
          tz = round(v);
        if (
          tx < 0 ||
          tz < 0 ||
          tx >= width ||
          tz >= height ||
          roadAt(u, v) < 0.14 ||
          map.water(tx, tz) ||
          map.tile(tx, tz) === 13
        )
          continue;
        if (map.solid(tx, tz) && !treeTiles.has(map.tile(tx, tz))) continue;
        if (openAt(u, v)[0] < 0.6) continue;
        flower(u, v, rand() < 0.8 ? a : c, bankAt(u, v));
      }
    }
  }
  Object.assign(brush, { tree, bush, fern, hedge, boulder, flower, bank, terrain, flora: true });
  return brush;
}
