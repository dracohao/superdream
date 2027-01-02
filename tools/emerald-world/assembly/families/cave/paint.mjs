import { formation } from "./formation.mjs";
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from "three";

// The border identifies the surrounding formation even in rooms with little exposed rock.
// Sand, upper floor, broken face, cap, mineral seam.
function stone(border) {
  switch (border[0].key) {
    case "General/368":
      return [0xc0b48f, 0xd5c69c, 0x566b69, 0x899582, 0xbad1ac];
    case "Cave/753":
      return [0x998278, 0xb09580, 0x464052, 0x675967, 0xd19c78];
    case "Cave/803":
    case "Cave/819":
      return [0xb87756, 0xc98a60, 0x4e3641, 0x754b48, 0xe99759];
    case "Cave/897":
      return [0xb9ac8b, 0xd4c6a6, 0x58606b, 0x89837a, 0xe6d6ac];
    default:
      return [0xaa9179, 0xc0a585, 0x514655, 0x786573, 0xd4b78a];
  }
}

const water = (c) => [17, 18, 19, 21, 109].includes(c.behavior);

function surface(c, palette) {
  if (c.key.startsWith("General/") && c.behavior === 12) return 0x629493;
  if (water(c)) return c.elevation === 1 ? 0x397588 : 0x325b74;
  if (c.behavior === 23) return 0x799694;
  if (c.key === "Cave/559" && c.layer === 1) return 0x857575;
  if (c.key === "Cave/909" && c.behavior === 32) return 0xafa38e;
  return palette[c.elevation >= 4 && c.elevation !== 15 ? 1 : 0];
}

const lips = new Set(["Cave/521", "Cave/721", "Cave/745", "Cave/818"]);
const mouths = new Set(["Cave/601", "Cave/652", "Cave/742", "Cave/825"]);
const portal = (c) => c && [96, 97, 101].includes(c.behavior) && c.key.startsWith("Cave/");
const stair = (c) => c?.key === "Cave/516" && !c.collision && !c.layer && !c.behavior;
const sides = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];

function terrain({ cells, width, height, actors, exits, border }, palette) {
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const at = (x, z) => (inside(x, z) ? cells[z * width + x] : border[(z & 1) * 2 + (x & 1)]);
  const positions = (events) => new Set(events.filter((e) => inside(e.x, e.z)).map((e) => e.x + width * e.z));
  const warps = positions(exits),
    objects = positions(actors);
  return cells.map((c, i) => {
    const x = i % width,
      z = Math.floor(i / width);
    const around = sides.map(([dx, dz]) => at(x + dx, z + dz));
    const [south, east, north, west] = around;
    const floor = { y: 0, color: surface(c, palette) };
    if (objects.has(i)) return floor;
    if (warps.has(i) && portal(c)) {
      return { y: 0, color: 0x392f3c, steps: c.behavior === 101 ? -1 : 1 };
    }
    // Keep the down-facing threshold open through the middle of its three-part sill.
    if (mouths.has(c.key) && north.behavior === 101 && warps.has(i - width)) return { y: 0, color: 0x392f3c };
    if (!c.collision || warps.has(i)) {
      if (
        stair(c) &&
        !north.collision &&
        !south.collision &&
        (stair(north) ||
          stair(south) ||
          north.elevation !== south.elevation ||
          (west.collision && east.collision))
      )
        floor.steps = 1;
      return floor;
    }

    // Jump lips and the edges of pools sit below the surrounding rock.
    const linked = around.filter((n) => n.collision && n.key.split("/")[0] === c.key.split("/")[0]);
    const upper = around.some((n) => !n.collision && [4, 5].includes(n.elevation));
    let y = upper ? 1.08 : 0.86;
    if (c.key.startsWith("General/")) y = c.elevation === 1 ? 0.28 : 0.52;
    else if ((lips.has(c.key) && c.behavior === 50) || (c.behavior >= 56 && c.behavior <= 63))
      y = upper ? 0.41 : 0.25;
    else if (c.elevation === 1 || c.behavior === 21) y = 0.31;
    else if (linked.length < 2 || c.elevation === 3) y = 0.48;
    else if (c.layer === 1 && c.behavior === 8) y = upper ? 0.69 : 0.56;
    return { y, color: y < 0.5 ? palette[2] : palette[3] };
  });
}

// Shared coordinates keep the wash continuous over run boundaries.
const wash = (x, z) => 0.94 + 0.055 * Math.sin(0.71 * x + 0.35 * z) + 0.06 * Math.cos(0.82 * z - 0.24 * x);

function batch(scene, name, fieldMaterial, illuminate) {
  const xyz = [],
    rgb = [],
    indices = [];
  const tint = new Color();
  // Smooth strips share indices by point identity. Hard breaks use new
  // points. The brush partitions these indices into its local draw cells.
  const shared = new WeakMap();
  function point(p) {
    if (shared.has(p)) return shared.get(p);
    const [x, y, z, k, color] = p;
    const i = xyz.length / 3;
    shared.set(p, i);
    tint.setHex(color);
    illuminate(tint, x, y, z);
    const gain = k * wash(x, z);
    xyz.push(x, y, z);
    rgb.push(tint.r * gain, tint.g * gain, tint.b * gain);
    return i;
  }
  function strip(a, b, c, d) {
    const i = point(a),
      j = point(b),
      k = point(c);
    indices.push(i, j, k);
    if (d) indices.push(i, k, point(d));
  }
  function facet(color, points, light) {
    const i = xyz.length / 3;
    if (!illuminate) tint.setHex(color);
    for (const [x, y, z, intensity = 1] of points) {
      if (illuminate) illuminate(tint.setHex(color), x, y, z);
      xyz.push(x, y, z);
      const k = intensity * light * wash(x, z);
      rgb.push(tint.r * k, tint.g * k, tint.b * k);
    }
    indices.push(i, i + 1, i + 2);
    if (points.length === 4) indices.push(i, i + 2, i + 3);
  }
  function finish() {
    if (!indices.length) return;
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(xyz, 3));
    g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true }));
    mesh.name = name;
    mesh.userData.fieldMaterial = fieldMaterial;
    scene.add(mesh);
  }
  return { facet, strip, finish };
}

// A corner belongs to every bed at that level. Pin stepped junctions and
// re-entrant corners. Only retreat into solid rock along an exposed rim.
function crown(get, x, z, y) {
  const cells = [get(x - 1, z - 1), get(x - 1, z), get(x, z), get(x, z - 1)];
  const levels = cells.map((t) => t?.y ?? 0);
  const [nw, sw, se, ne] = levels.map((h) => +(h === y));
  const n = nw + sw + se + ne;
  const fold = Math.sin(1.61 * x + 0.83 * z) * Math.cos(1.13 * z - 0.38 * x);
  const dip = Math.sin(0.86 * x - 1.72 * z);
  const point = (u, v, drop, gain) => [x - 0.5 + u, y - drop, z - 0.5 + v, gain];
  if (n === 4) return point(0.21 * dip, 0.21 * fold, y * (0.13 + 0.12 * fold), 0.91 - 0.26 * fold);
  if (n > 2 || levels.some((h) => h && h !== y)) return point(0, 0, 0, 1);
  // The backs of continuous beds have a common bevel so they can
  // share a single face. Pin their ends where the exposed wall begins.
  if (cells.includes(undefined)) {
    if (n !== 2) return point(0, 0, 0, 1);
    return point((se + ne - nw - sw) * 0.06, (sw + se - nw - ne) * 0.06, 0, 1);
  }
  const cut = (Math.min(0.28, y * 0.4) * (0.74 + 0.24 * dip)) / n;
  return point((se + ne - nw - sw) * cut, (sw + se - nw - ne) * cut, y * (0.13 + 0.09 * fold), 1.16);
}

// A mineral pocket replaces the middle of a split plate. Its keel and
// shoulders share the cap's perimeter, with the point below the old roof.
function plate(rock, palette, tile, rim, x, z, mineral) {
  const strike = Math.sin(0.64 * x + 0.37 * z) + Math.cos(0.51 * z - 0.26 * x);
  const light = 0.96 + 0.095 * strike;
  if (strike < 0) rim.push(rim.shift());
  const fracture = Math.sin(2.3 * x - 1.91 * z + 0.88 * Math.sin(x + 0.79 * z));
  if (tile.y < 0.55 || Math.abs(strike) < 1.52 || fracture < 0.62) {
    // Split the flanks of the deposit along the strike of the vein.
    if (Math.abs(strike) > 1.26 && tile.y > 0.5) {
      const [a, b, c, d] = rim;
      rock.facet(tile.color, [a, b, c], light * (0.94 - 0.05 * fracture));
      rock.facet(tile.color, [a, c, d], light * (1.02 + 0.04 * fracture));
    } else rock.facet(tile.color, rim, light);
    return;
  }
  const [a, b, c, d] = rim;
  const mix = (p, q, t, drop) => [p[0] + (q[0] - p[0]) * t, tile.y - drop, p[2] + (q[2] - p[2]) * t];
  const size = 0.22 + 0.12 * Math.sin(x + z);
  const core = mix(a, c, 0.46 + 0.15 * Math.sin(x - z), 0.18);
  const l = mix(core, b, size, 0.21),
    r = mix(core, d, size * 0.68, 0.19);
  const tip = mix(core, c, 0.19, 0.015);
  const root = mix(core, a, 0.54, 0.15),
    end = mix(core, c, 0.63, 0.14);
  rock.facet(tile.color, [a, b, l], light);
  rock.facet(tile.color, [b, c, l], light * 0.81);
  rock.facet(tile.color, [c, d, r], light * (1.02 + 0.04 * fracture));
  rock.facet(tile.color, [d, a, r], light * 0.94);
  rock.facet(palette[2], [a, l, root, r], 0.72);
  rock.facet(palette[2], [c, r, end, l], 0.88);
  rock.facet(mineral, [root, l, tip], 0.53);
  rock.facet(mineral, [l, end, tip], 0.88);
  rock.facet(palette[4], [end, r, tip], 1.16);
  rock.facet(mineral, [r, root, tip], 1.05);
}

// The bed dips across successive faces and turns corners at the same
// elevation. Let it pinch into a dark joint between mineral exposures.
function face(rock, palette, a, b, x, z, dx, dz, bottom, top) {
  const height = top - bottom;
  const foot = (u, v) => [u, bottom, v, 0.52];
  const left = foot(x, z),
    right = foot(x + dz, z - dx);
  if (height < 0.43) {
    rock.facet(palette[2], [left, right, b, a], 1);
    return;
  }
  function section([u, , v], p) {
    const wave = Math.sin(1.27 * u + 0.76 * v) + 0.54 * Math.cos(2.11 * v - 0.49 * u);
    const split = 0.44 + 0.105 * wave;
    const width = 0.076 + 0.044 * Math.sin(2.53 * u - 1.81 * v);
    const point = (h, k, gain) => [u + (p[0] - u) * k, bottom + height * h, v + (p[2] - v) * k, gain];
    return [point(split, 0.55, 1.08), point(split + width, 0.42, 0.79)];
  }
  const [l, L] = section(left, a),
    [r, R] = section(right, b);
  const ore = Math.cos(0.81 * x - 0.56 * z) + Math.sin(1.13 * z + 0.33 * x);
  rock.facet(palette[2], [left, right, r, l], 0.92 + 0.1 * ore);
  rock.facet(ore > -0.56 ? palette[4] : palette[2], [l, r, R, L], 0.62 + 0.14 * ore);
  rock.facet(palette[3], [L, R, b, a], 0.87 + 0.08 * ore);
}

// Trim belongs to the existing strata batch. Keep its random sequence private.
function weather(seed) {
  let state = seed;
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
}

const between = (a, b, t) => a.slice(0, 3).map((v, i) => v + (b[i] - v) * t);
const pool = (u, v) => Math.exp(-u * u - v * v);

// Light is baked in linear space. Blue bounce along wet edges gives way to
// amber light down the aisle, with a wider shaft in the inner sanctuary.
function chamberLight(inner) {
  return (tint, x, y, z) => {
    const u = x - 10,
      v = z + 0.36 * u + 0.3 * Math.sin(1.7 * x + z);
    const sun = pool((u - 0.32 * (z - 10)) / 3.6, (v - 10) / 6) + 0.85 * pool(u / 2.2, (z - 3) / 2);
    const sea = inner
      ? pool(u / 2.4, (z - 3.5) / 2) +
        pool((Math.abs(u) - 4) / 2, (z - 7) / 2.1) +
        pool((Math.abs(u) - 4) / 2.6, (z - 17) / 2.4)
      : pool(u / 3.8, (z - 17.6) / 2.4) + pool((u + 3) / 2, (v - 7) / 3) + pool((u - 2) / 2.4, (v - 12) / 3);
    const ripple = 0.5 + 0.5 * Math.sin(4 * v + Math.sin(x - 2 * z));
    const k = (0.53 + 0.47 * ripple) * sea;
    const shaft = 0.77 + 0.43 * pool((u + 0.53 * (z - 11) + 0.55 * Math.sin(2 * v)) / 1.62, (z - 10) / 8);
    tint.multiplyScalar(shaft);
    tint.r *= 0.34 + 1.25 * sun + 0.14 * y;
    tint.g *= 0.49 + 0.86 * sun + 0.83 * k + 0.18 * y;
    tint.b *= 0.71 + 0.43 * sun + 1.14 * k + 0.23 * y;
  };
}

// A single recessed tablet spans a run of authored inscription stones.
// Follow every original crown edge so that the sloping front has no gaps.
function tablet(rock, rim, random) {
  const n = rim.length / 2;
  const band = (inset, y, color, light) => {
    const next = rim.map((p, i) => {
      const j = i < n ? i : 2 * n - 1 - i;
      return [
        p[0] + inset * (j === 0 ? -1 : j === n - 1 ? 1 : 0),
        y,
        p[2] + (i < n ? inset : -inset),
        0.86 + 0.24 * random(),
      ];
    });
    for (let i = 0; i < rim.length; i++) {
      const j = (i + 1) % rim.length;
      rock.facet(color, [rim[i], rim[j], next[j], next[i]], light);
    }
    rim = next;
  };
  band(0.088, 0.852, 0xbb996b, 1);
  band(0.038, 0.86, 0xffd690, 1.12);
  band(0.042, 0.803, 0x483c42, 0.77);
  band(0.026, 0.816, 0xb68959, 1);
  for (let i = 0; i < n - 1; i++)
    rock.facet(0x466771, [rim[i], rim[i + 1], rim[2 * n - 2 - i], rim[2 * n - 1 - i]], 0.9);
}

// A vein tapers into the roof at both ends. Dark cleft, translucent
// shoulders and a fine bright fracture share the same broken centerline.
function vein(rock, rim, random) {
  const [a, b, c, d] = rim;
  const center = between(a, c, 0.36 + 0.25 * random());
  center[1] = 0.84;
  let last, lastWidth;
  for (const [p, t, w] of [
    [a, 0, 0],
    [a, 0.42, 0.09],
    [a, 0.75, 0.26],
    [c, 0.84, 0.15],
    [c, 0.48, 0.24],
    [c, 0, 0],
  ]) {
    const mid = between(between(p, center, t), random() < 0.5 ? b : d, t * random() * 0.48);
    const row = [-1, -0.4, -0.09, 0.09, 0.48, 1].map((s, i) => {
      const q = between(mid, s < 0 ? b : d, Math.abs(s) * w);
      q[1] += w * [0, -0.21, -0.08, -0.1, -0.24, 0][i];
      return q;
    });
    if (last) {
      rock.facet(0x506575, [b, row[0], last[0]], 0.94);
      rock.facet(0x617780, [d, last[5], row[5]], 1);
      [0x324358, 0x2fbcbe, 0xadfff1, 0x55e6d1, 0x396173].forEach((color, i) => {
        const points = [last[i], row[i], row[i + 1], last[i + 1]];
        if (!w) points.splice(2, 1);
        if (!lastWidth) points.pop();
        rock.facet(color, points, i === 2 ? 1.65 : 1);
      });
    }
    lastWidth = w;
    last = row;
  }
}

// Stone voussoirs spring from the wall on either side of the stair.
// The vault leans into the rock so its opening reads from above.
function vault(rock, x, z, radius, random) {
  const count = radius > 1 ? 13 : 9;
  function section(angle, dr, depth) {
    const r = radius + dr,
      h = r * Math.sin(angle);
    return [x + r * Math.cos(angle), 0.72 + h * 0.87, z + depth - 0.32 * h];
  }
  // Projecting spring blocks seat the arch on the shoulders of the recess.
  for (const side of [-1, 1]) {
    const u = x + side * (radius + 0.21);
    let last;
    for (const [h, w, d, color] of [
      [0.43, 0.25, 0.28],
      [0.84, 0.25, 0.28, 0x756264],
      [0.91, 0.32, 0.34, 0xc19c69],
      [0.99, 0.32, 0.34, 0x957753],
      [1.04, 0.26, 0.29, 0xf7cf87],
    ]) {
      const row = [
        [u - w, h, z - 0.44],
        [u - w, h, z + d],
        [u + w, h, z + d],
        [u + w, h, z - 0.44],
      ];
      if (last)
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4;
          rock.facet(color, [last[j], last[k], row[k], row[j]], 1);
        }
      last = row;
    }
    rock.facet(0xc49767, last, 1);
  }
  for (let i = 0; i < count; i++) {
    const key = i === (count - 1) / 2;
    const width = key ? 0.56 : 0.38 + 0.08 * random();
    const light = 0.79 + 0.3 * random();
    const profile = (angle) =>
      [
        [0, -0.42],
        [0, 0],
        [0.055, 0.065],
        [0.105, 0.065],
        [0.14, 0.024],
        [width - 0.06, 0.024],
        [width, -0.055],
        [width, -0.42],
      ].map(([dr, depth]) => section(angle, dr, depth + (key ? 0.07 : 0)));
    const a = profile((i * Math.PI) / count),
      b = profile(((i + 1) * Math.PI) / count);
    [0x304554, 0xb18758, 0xffdc92, 0x795342, key ? 0xc99458 : 0x998676, 0xd1b688, 0x716568].forEach(
      (color, j) => rock.facet(color, [a[j], a[j + 1], b[j + 1], b[j]], light),
    );
    for (const p of [a, b]) {
      const cap = [p[0], p[1], p[6], p[7]];
      rock.facet(0x594951, p === a ? cap.reverse() : cap, 0.87);
    }
  }
}

// Keep the original rectangular water footprint. Salt collects at the lip
// while thin interrupted reflections sit over the deeper blue middle.
function brine(batch, rim, random) {
  const center = between(rim[0], rim[2], 0.5);
  center[1] = rim[0][1];
  const depth = ([x, y, z]) => [
    x,
    y,
    z,
    0.46 +
      0.18 * Math.sin(x * 1.61 + z * 3.31) +
      0.12 * Math.cos(z * 2.4 - x) +
      0.44 * (y > 0 ? 1 : pool((z - 16.5) / 0.75, 0)),
  ];
  rim = rim.map(depth);
  for (let i = 0; i < 4; i++) batch.facet(0x38b9bd, [rim[i], rim[(i + 1) % 4], depth(center)], 0.94);
  for (let i = 0; i < 2; i++) {
    if (random() < 0.39) continue;
    const [x, y, z] = center;
    const u = x + 0.32 * (random() - 0.5),
      v = z + (i - 0.5) * 0.34 + 0.28 * (random() - 0.5);
    const w = 0.08 + random() * 0.23;
    batch.facet(
      i ? 0x78e7d8 : 0xc4fff0,
      [
        [u - w, y + 0.006, v],
        [u, y + 0.006, v + 0.025],
        [u + w, y + 0.006, v - 0.04],
        [u + 0.04, y + 0.006, v - 0.014],
      ],
      0.87,
    );
  }
}

function paving(ground, get, x, z, random) {
  function corner(u, v) {
    const near = [get(u, v), get(u - 1, v), get(u, v - 1), get(u - 1, v - 1)];
    if (near.some((t) => t?.y || t?.steps || t?.color !== get(x, z).color))
      return [u - 0.5, 0, v - 0.5, near.some((t) => t?.y) ? 0.38 : 0.81];
    return [
      u - 0.5 + 0.17 * Math.sin(17 * u + 9 * v) + 0.14 * Math.cos(3 * v),
      0,
      v - 0.5 + 0.12 * Math.sin(7 * v - 3 * u),
      0.81,
    ];
  }
  const rim = [corner(x, z), corner(x, z + 1), corner(x + 1, z + 1), corner(x + 1, z)];
  const light = 0.92 + 0.16 * random();
  const inner = rim.map(([u, , v], i) => {
    const dx = i < 2 ? -1 : 1,
      dz = i === 0 || i === 3 ? -1 : 1;
    const wear = 0.012 + 0.024 * random();
    const du = get(x + dx, z)?.y ? 0.11 + 0.09 * random() : wear;
    const dv = get(x, z + dz)?.y ? 0.11 + 0.09 * random() : wear;
    const along = rim[3 - i],
      across = rim[i ^ 1];
    return [
      u + (along[0] - u) * du + (across[0] - u) * dv,
      0,
      v + (along[2] - v) * du + (across[2] - v) * dv,
      1,
    ];
  });
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    ground.facet(0xc7ad8c, [rim[i], rim[j], inner[j], inner[i]], light * [0.97, 0.86, 1.05, 1.14][i]);
  }
  ground.facet(0xc7ad8c, inner, light);
}

export function paint(reading, scene) {
  const { width, height, border } = reading;
  scene.userData.indoor = !border.some((c) => c.key === "General/368" && c.behavior === 21);
  const inner = reading.id === "24.72";
  const sealed = inner || reading.id === "24.71";
  if (!sealed) {
    const palette = stone(border);
    const tiles = terrain(reading, palette);
    formation(reading, tiles, palette, batch.bind(null, scene), weather, water);
    return;
  }
  const random = weather(0x6ac1 + reading.layout);
  const ore = weather(0x2ffe + reading.layout);
  const light = chamberLight(inner);
  const palette = [0xbda383, 0xdbbf8d, 0x354052, 0x586676, 0xffcb82];
  const flooded = reading.cells.some((c) => water(c) && !c.collision);
  const mineral = border[0].key === "Cave/897" ? 0x9cd3de : flooded ? 0x74bcae : palette[4];
  const tiles = terrain(reading, palette);
  const get = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? tiles[z * width + x] : undefined);
  const ground = batch(scene, "Cave bed", 1, light);
  const rock = batch(scene, "Strata", 0, light);
  const key = (x, z) => reading.cells[z * width + x]?.key;
  {
    const exit = reading.exits[0];
    vault(rock, exit.x, inner ? 2.46 : exit.z - 0.46, inner ? 1.53 : 0.61, random);
  }
  const steps = batch(scene, "Treads", 0);
  // Contact wash follows the actual foot of the wall on the flat bed.
  function rise(x, z) {
    return Math.max(
      get(x, z)?.y ?? 0,
      get(x - 1, z)?.y ?? 0,
      get(x, z - 1)?.y ?? 0,
      get(x - 1, z - 1)?.y ?? 0,
    );
  }
  const bed = (x, z) => [x - 0.5, 0, z - 0.5, 1 - 0.36 * rise(x, z)];
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const tile = get(x, z);
      if (tile.y) {
        const rim = [
          crown(get, x, z, tile.y),
          crown(get, x, z + 1, tile.y),
          crown(get, x + 1, z + 1, tile.y),
          crown(get, x + 1, z, tile.y),
        ];
        for (let i = 0; i < 4; i++) {
          const [dx, dz] = sides[i];
          const bottom = get(x + dx, z + dz)?.y;
          const u = x + (dx - dz) / 2,
            v = z + (dz + dx) / 2;
          const a = rim[(i + 1) % 4],
            b = rim[(i + 2) % 4];
          if (bottom === undefined) {
            // Only the straight middle of an outer bevel can span cells.
            // Keep each run inside one five-cell culling block.
            const same = (t) => get(x + dz * t, z - dx * t)?.y === tile.y;
            const middle = (t) => same(t - 1) && same(t) && same(t + 1);
            const block = (t) =>
              Math.floor((x + dz * t) / 5) === Math.floor(x / 5) &&
              Math.floor((z - dx * t) / 5) === Math.floor(z / 5);
            let n = 1;
            if (middle(0)) {
              if (block(-1) && middle(-1)) continue;
              while (block(n) && middle(n)) n++;
            }
            const end = n === 1 ? b : crown(get, u + dz * n + 0.5, v - dx * n + 0.5, tile.y);
            rock.facet(palette[2], [[u, 0, v, 0.52], [u + dz * n, 0, v - dx * n, 0.52], end, a], 1);
          } else if (bottom === 0 && tile.y === 0.86) {
            // Recess the plinth below a worn lip. A thin band of reflected
            // water light picks out the stone above the dark contact line.
            const profile = (p, t, q) => [
              [p, 0, t, 0.39],
              [p, 0.13, t, 1],
              [...between([p, 0.21, t], q, 0.15), 0.74],
              [...between([p, 0.34, t], q, 0.09), 1.16],
              q,
            ];
            const l = profile(u, v, a),
              r = profile(u + dz, v - dx, b);
            [0x475669, 0x334755, 0x65a69e, 0x617286].forEach((color, j) =>
              rock.facet(color, [l[j], r[j], r[j + 1], l[j + 1]], 0.95),
            );
          } else if (bottom < tile.y) {
            face(rock, palette, a, b, u, v, dx, dz, bottom, tile.y);
          }
        }
        const id = key(x, z);
        if (id === "Cave/565" || id === "Cave/567") {
          if (key(x - 1, z) !== id) {
            const back = [],
              front = [];
            let u = x;
            do {
              back.unshift(crown(get, u, z, tile.y));
              front.push(crown(get, u, z + 1, tile.y));
            } while (key(u++, z) === id);
            tablet(rock, [...back, ...front], random);
          }
        } else if ((lips.has(id) && z < height - 3) || (id === "Cave/753" && key(x, z + 1) === "Cave/567")) {
          brine(rock, rim, random);
        } else if (tile.y === 0.86 && ore() < (x < 3 || x > 17 || z < 2 ? 0.088 : 0.21)) {
          if (Math.sin(z * 0.64 + x * 0.35) < 0) rim.push(rim.shift());
          vein(rock, rim, random);
        } else if (tile.y > 0.55 && sides.some(([dx, dz]) => get(x + dx, z + dz)?.y === 0)) {
          // Fracture the exposed shoulder into broad, uneven bevels.
          const center = [x + 0.22 * (random() - 0.5), tile.y, z + 0.24 * (random() - 0.5)];
          const inset = rim.map((p) => {
            const q = between(p, center, 0.19 + 0.45 * random());
            q[1] = tile.y - 0.058 * random();
            return q;
          });
          for (let j = 0; j < 4; j++) {
            const k = (j + 1) % 4;
            rock.facet(palette[3], [rim[j], rim[k], inset[k], inset[j]], 0.59 + 0.57 * random());
          }
          rock.facet(palette[3], inset, 1.15);
        } else if (sides.every(([dx, dz]) => get(x + dx, z + dz)?.y === 0)) {
          // Weathered freestanding stones retain the original square foot.
          const peak = [x + 0.09 * Math.sin(z), tile.y, z + 0.1 * Math.cos(x)];
          for (let i = 0; i < 4; i++)
            rock.facet(palette[3], [rim[i], rim[(i + 1) % 4], peak], [1, 0.85, 0.62, 0.76][i]);
        } else plate(rock, palette, tile, rim, x, z, mineral);
        x++;
        continue;
      }
      if (!tile.steps && tile.color === palette[0]) {
        paving(ground, get, x++, z, random);
        continue;
      }
      if (water(reading.cells[z * width + x])) {
        brine(ground, [bed(x, z), bed(x, z + 1), bed(x + 1, z + 1), bed(x + 1, z)], random);
        x++;
        continue;
      }
      ground.facet(tile.color, [bed(x, z), bed(x, z + 1), bed(x + 1, z + 1), bed(x + 1, z)], 1);
      if (tile.steps) {
        for (let j = 0; j < 4; j++) {
          const w = 0.54 + j * 0.078;
          const v = z + tile.steps * (j - 1.5) * 0.224;
          const h = 0.009,
            d = 0.096;
          const a = x - w / 2,
            b = x + w / 2;
          const edge = v + d - 0.018 * random();
          steps.facet(
            0xe0ba83,
            [
              [a + 0.02, h, v - d, 0.33],
              [a, h, edge],
              [b, h, v + d],
              [b - 0.02, h, v - d, 0.47],
            ],
            0.59 + j * 0.18,
          );
          steps.facet(
            0xffda94,
            [
              [a, h, edge],
              [a + 0.025, h, edge + 0.026],
              [b - 0.014, h, v + d + 0.025],
              [b, h, v + d],
            ],
            1.1,
          );
        }
      }
      x++;
    }
  }
  ground.finish();
  rock.finish();
  steps.finish();
}
