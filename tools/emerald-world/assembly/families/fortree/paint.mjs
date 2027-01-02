import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Vector3,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const wood = [0xc1824c, 0xd3995c, 0xdba869, 0xca9054, 0xe1ad71];
const bark = 0x70452f,
  cord = 0xeabb76;
const noise = (x, z) => Math.abs(Math.sin(x * 37.7 + z * 93.1) * 43758) % 1;
const key = (c, n) => c?.key === "Fortree/" + n;
const open = (c) => c && !c.collision;
const deck = (c) =>
  open(c) &&
  c.behavior === 10 &&
  c.elevation === 4 &&
  (c.layer === 1 ? key(c, 571) || key(c, 575) : c.layer === 0 && [572, 573, 574].some((n) => key(c, n)));
const rope = (c) =>
  open(c) &&
  !c.layer &&
  c.behavior === 120 &&
  ((key(c, 598) && c.elevation === 4) || (key(c, 590) && c.elevation === 15));
const ladder = (c, n) => open(c) && key(c, n) && c.layer === 1 && c.behavior === 10 && !c.elevation;

function group(parent, name, x, z) {
  const g = new Group();
  g.name = name;
  g.position.set(x, 0, z);
  parent.add(g);
  return g;
}

function box(g, color, x, y, z, w, h, d, material = 0) {
  return sculpt(g, new BoxGeometry(w, h, d), color, x, y, z, material);
}

function pole(g, color, radius, a, b, foot = radius) {
  const start = new Vector3(...a),
    end = new Vector3(...b);
  const axis = end.clone().sub(start),
    mid = start.lerp(end, 0.5);
  const mesh = sculpt(g, new CylinderGeometry(radius, foot, axis.length(), 8), color, ...mid);
  mesh.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), axis.normalize());
}

// Broad breaks in the canopy carry across strip seams and up into the leaves.
function opening(x, z) {
  return 0.5 + 0.32 * Math.sin(0.76 * x + 0.48 * z) + 0.18 * Math.cos(1.25 * z - 0.46 * x);
}

function meadow(mesh, surface) {
  const { geometry, position, material } = mesh;
  const p = geometry.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) {
    const x = position.x + p.getX(i),
      z = position.z + p.getZ(i);
    const light = opening(x, z);
    // Share the meadow edge between adjoining beds, keeping the short-grass
    // clearings legible inside the taller growth.
    let cover = 0;
    for (const u of [x - 0.5, x + 0.5])
      for (const v of [z - 0.5, z + 0.5]) {
        const ground = surface(u, v);
        if (ground === 0x63994c || ground === 0x427b49) cover += 0.25;
      }
    const tint = material.color
      .clone()
      .lerp(new Color(0x99bf64), 0.34)
      .lerp(new Color(0x387951), 0.62 * cover)
      .lerp(new Color(0x235f50), 0.58 * (1 - light))
      .lerp(new Color(0xd4dc69), 0.36 * light ** 3);
    colors.push(...tint);
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  material.color.set(0xffffff);
  material.vertexColors = true;
}

// A folded blade and a buttress both run from a wide foot to a fine tip.
// Keep the ridge continuous as it bends, with the shaded sides tucked under.
function growth(g, x, y, z, size, seed, stand) {
  // Very narrow stand ends have less than a blade's width at archive precision.
  if (stand && size < 0.08) {
    const height = y + 0.87 * size;
    sculpt(g, new CylinderGeometry(0, size * 0.85, height, 5), 0x39734a, x, height / 2, z);
    return;
  }
  const light = opening(x, z);
  const positions = [],
    colors = [],
    indices = [];
  function strip(angle, rows) {
    const dx = Math.cos(angle),
      dz = Math.sin(angle);
    const first = positions.length / 3;
    for (const [reach, height, drift, width, fold, color] of rows) {
      const n = positions.length / 3;
      for (const side of width ? [-1, 0, 1] : [0]) {
        const offset = drift + side * width;
        positions.push(dx * reach - dz * offset, height - Math.abs(side) * fold, dz * reach + dx * offset);
        colors.push(...new Color(color).multiplyScalar(side ? 0.64 + 0.14 * side : 1));
      }
      if (n === first) continue;
      if (!width) indices.push(n - 3, n - 2, n, n - 2, n - 1, n);
      else for (let a = n - 3; a < n - 1; a++) indices.push(a, a + 1, a + 3, a + 1, a + 4, a + 3);
    }
  }

  const phase = seed * 6;
  if (stand) {
    // Let the lower lobes lift clear of the flared, moss-darkened roots.
    const base = Math.min(y, 0.65 * size);
    for (let i = 0; i < 3; i++) {
      const angle = phase + i * 2.1;
      const lobe = sculpt(
        g,
        new IcosahedronGeometry(size * (0.78 - 0.09 * i)),
        new Color([0x195446, 0x328355, 0x79b94e][i]).lerp(new Color(0xcddb57), light ** 3 * 0.26 * i),
        x + Math.cos(angle) * size * 0.3,
        y + size * 0.24 * i,
        z + Math.sin(angle) * size * 0.3,
      );
      lobe.scale.set(1, i ? 0.76 : 0.52, 0.94);
      lobe.rotation.y = angle;
      const run = Math.min(0.96 * size, 0.47);
      strip(angle + 0.8, [
        [0, y, 0.02 * run, 0.36 * run, 0.26 * base, 0x50352c],
        [0.39 * run, 0.43 * base, -0.08 * run, 0.27 * run, 0.48 * base, 0xa26439],
        [0.74 * run, 0.18 * base, 0.08 * run, 0.17 * run, 0.22 * base, 0xbc894c],
        [run, -0.015, 0.16 * run, 0, 0, 0x61472e],
      ]);
    }
  }

  const count = stand ? 4 : 9;
  const start = stand ? y + 0.69 * size : -0.012;
  for (let i = 0; i < count; i++) {
    const tier = i / count,
      angle = phase + 2.4 * i;
    const skirt = !stand && i < 4;
    const length = size * (skirt ? 1 - 0.14 * tier : 1 - 0.55 * tier);
    const width = length * (skirt ? 0.32 : 0.22);
    const h = stand ? 0.22 * size : (skirt ? 0.28 + 0.4 * tier : 0.45 + 0.61 * tier) * size;
    const bend = Math.sin(angle) * length * 0.16;
    const green = new Color(skirt ? 0x226d50 : tier < 0.68 ? 0x499849 : 0x91c848).lerp(
      new Color(0xe4df62),
      light ** 2 * (skirt ? 0.25 : 0.61),
    );
    strip(angle, [
      [0, start, 0, 0.052 * size, 0.02 * size, 0x205645],
      [0.38 * length, start + 0.82 * h, 0, width, 0.1 * size, green],
      [0.74 * length, start + h, bend * 0.4, 0.83 * width, 0.085 * size, green],
      [length, start + h * (0.33 + 0.55 * tier), bend, 0, 0, green.clone().lerp(new Color(0xffed82), 0.36)],
    ]);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  sculpt(g, geometry, 0xffffff, x, 0, z);
}

function crown(g, x, y, z, size, seed) {
  for (let i = 0; i < 3; i++) {
    const a = seed * 6 + i * 2.1;
    const leaf = sculpt(
      g,
      new DodecahedronGeometry(size * (0.78 - 0.09 * i)),
      [0x246653, 0x4c9056, 0x86b95b][i],
      x + Math.cos(a) * size * 0.3,
      y + size * 0.24 * i,
      z + Math.sin(a) * size * 0.3,
    );
    leaf.scale.set(1, 0.76, 0.94);
    leaf.rotation.y = a;
  }
}

// Both ends share the landing datum. Only the handlines droop between posts.
function span(scene, left, right, z, depth, gap) {
  const g = group(scene, "span", left - 0.5, z + (depth - 1) / 2);
  const length = right - left,
    count = length * 3;
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) / 3;
    box(g, wood[Math.floor(noise(x + left, z) * 5)], x, -0.06, 0, 0.318, 0.12, depth - 0.06);
  }
  for (const sign of [-1, 1]) {
    const side = sign * (depth / 2 - 0.055);
    box(g, bark, length / 2, -0.17, side, length, 0.13, 0.11);
    for (let l = 0; l < length;) {
      const row = z + (sign > 0 ? depth - 1 : 0);
      if (gap(left + l, row, sign)) {
        l++;
        continue;
      }
      let r = l + 1;
      while (r < length && !gap(left + r, row, sign)) r++;
      const bays = Math.ceil((r - l) / 2.6);
      let last;
      for (let j = 0; j <= bays; j++) {
        const x = l + 0.105 + ((r - l - 0.21) * j) / bays;
        const top = [x, 0.56, side];

        pole(g, bark, 0.055, [x, -0.26, side], [x, 0.68, side], 0.075);
        pole(g, cord, 0.079, [x, 0.48, side], [x, 0.59, side]);
        if (last) {
          let prev = last;
          for (let k = 1; k <= 4; k++) {
            const t = k / 4;
            const next = [last[0] + (x - last[0]) * t, 0.56 - 0.62 * t * (1 - t), side];
            pole(g, cord, 0.031, prev, next);
            prev = next;
          }
        }
        last = top;
      }
      l = r;
    }
  }
}

function platform(scene, x, z, rows, cut) {
  const g = group(scene, "deck", x, z);
  const front = rows - 0.5;
  // Forks spread out beneath the boards. Keep the south lip open at ladders.
  pole(g, bark, 0.81, [-0.12, -1.43, front - 0.55], [0, -0.13, front - 0.62], 1.04);
  for (const s of [-1, 1]) {
    pole(g, 0x895536, 0.16, [s * 0.47, -1.16, front - 0.42], [s * 1.94, -0.27, front - 0.12], 0.32);
    box(g, bark, s * 1.43, -0.19, front - 0.09, 1.94, 0.2, 0.16);
    box(g, 0x975933, s * 1.43, -0.09, front, 1.94, 0.15, 0.09);
    if (cut) {
      box(g, bark, s * 0.414, -0.07, front + 0.85, 0.105, 0.14, 2.3);
      box(g, cord, s * 0.414, 0.012, front, 0.12, 0.035, 0.16);
    }
  }
  if (cut) {
    const rungs = group(g, "ladder", 0, front);
    for (let i = 0; i < 8; i++) box(rungs, wood[i % 3], 0, -0.048, -0.19 + i * 0.29, 0.8, 0.096, 0.119);
  } else {
    box(g, bark, 0, -0.17, front - 0.09, 1, 0.18, 0.16);
    box(g, 0x975933, 0, -0.09, front, 1, 0.15, 0.09);
  }
  for (let i = 0; i < rows * 4; i++) {
    const v = -0.375 + i / 4,
      color = wood[Math.floor(noise(x + i, z) * 5)];
    if (cut && v > front - 0.25) {
      for (const s of [-1, 1]) box(g, color, s * 1.48, -0.065, v, 2.04, 0.13, 0.239);
    } else box(g, color, 0, -0.065, v, 5, 0.13, 0.239);
  }

  // Recessed entry with two ochre shutters under a layered leaf roof.
  const door = group(g, "porch", 0, -1);
  box(door, bark, 0, 0.78, -0.81, 3.1, 1.65, 0.56);
  box(door, 0x382934, 0, 0.57, -0.51, 0.94, 1.14, 0.07);
  for (const s of [-1, 1]) {
    box(door, 0xc38a50, s * 1.06, 0.56, -0.25, 1, 0.99, 0.62);
    pole(door, bark, 0.09, [s * 0.57, 0, 0.09], [s * 0.57, 1.64, 0.09]);
    box(door, 0x653e32, s * 1.1, 0.69, 0.08, 0.53, 0.55, 0.09);
    box(door, 0xffcf72, s * 1.1, 0.69, 0.135, 0.41, 0.41, 0.04);
    box(door, bark, s * 1.1, 0.69, 0.16, 0.05, 0.45, 0.035);
  }
  for (let i = 0; i < 3; i++) {
    const roof = sculpt(
      door,
      new CylinderGeometry(0.73 - i * 0.34, 1.03 - i * 0.34, 0.5, 10),
      [0x215748, 0x39835b, 0x7aaa52][i],
      0,
      1.77 + i * 0.4,
      -0.76,
    );
    roof.scale.set(2.04, 1, 1.21);
  }
}

// Route bridges have paired north/south courses, including a pass-through
// in the northern course. Match the pair, never a single behavior in isolation.
function course(a, b) {
  if (!open(a) || !open(b) || a.elevation !== b.elevation) return;
  const pair = (n, m = n + 8) => key(a, n) && key(b, m);
  if (
    a.elevation === 4 &&
    a.layer === 1 &&
    b.layer === 1 &&
    pair(751) &&
    a.behavior === 115 &&
    b.behavior === 115
  )
    return 115;
  if (a.elevation === 4 && a.layer === 1 && b.layer === 1 && pair(766) && !a.behavior && !b.behavior)
    return 112;
  if (a.layer || b.layer) return;
  if (a.elevation === 15) {
    if (pair(531) && !a.behavior && !b.behavior) return 112;
    if (pair(757, 671) && !a.behavior && b.behavior === 115) return 115;
    if (a.behavior === b.behavior) {
      if (a.behavior === 112 && (pair(528) || pair(534) || pair(535))) return 112;
      if (a.behavior === 114 && (pair(645) || pair(646) || pair(647))) return 114;
      if (a.behavior === 115 && (pair(661) || pair(662) || pair(663))) return 115;
    }
  }
  if (a.elevation !== 4) return;
  if (!a.behavior && !b.behavior && (pair(529) || pair(533) || pair(532) || pair(532, 539))) return 112;
  if (
    (pair(763) && a.behavior === 122 && b.behavior === 122) ||
    (pair(764) && a.behavior === 123 && b.behavior === 123)
  )
    return 114;
  if ((pair(779) || pair(780)) && a.behavior === 124 && b.behavior === 125) return 115;
}

export function paint(reading, scene) {
  const island = reading.id === "26.57";
  if (island) scene.name = "Faraway Island Interior";
  const plant = island ? growth : crown;
  scene.userData.indoor = false;
  const { cells, width, height, actors, exits } = reading;
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x] : null);
  const events = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const reserved = (x, z) => events.has(z * width + x);
  const low = new Set(),
    landings = new Set();
  const sink = (x, z) => low.add(z * width + x);
  const gap = (x, z, s) =>
    reserved(x, z) ||
    key(at(x, z), 590) ||
    (open(at(x, z + s)) && at(x, z + s).elevation === 4 && !low.has((z + s) * width + x));

  for (const { x, z } of exits) {
    const door = at(x, z);
    // A paired south-facing exit gets a flush sill, with no overhead rail.
    if (
      key(door, 782) &&
      key(at(x + 1, z), 783) &&
      door.behavior === 101 &&
      at(x + 1, z).behavior === 101 &&
      open(door) &&
      open(at(x + 1, z)) &&
      exits.some((e) => e.x === x + 1 && e.z === z) &&
      key(at(x, z + 1), 790) &&
      key(at(x + 1, z + 1), 791)
    ) {
      const sill = group(scene, "sill", x + 0.5, z);
      for (let i = 0; i < 4; i++) box(sill, wood[i], 0, -0.04, i * 0.24 - 0.36, 2, 0.08, 0.226);
      sink(x, z);
      sink(x + 1, z);
      continue;
    }
    if (
      !key(door, 565) ||
      door.behavior !== 96 ||
      !open(door) ||
      !key(at(x - 1, z), 564) ||
      !key(at(x + 1, z), 566) ||
      !key(at(x, z - 1), 557)
    )
      continue;
    let rows = 0;
    while ([-1, 0, 1].every((dx) => deck(at(x + dx, z + 1 + rows)))) rows++;
    if (!rows) continue;
    const end = z + rows;
    const cut = ladder(at(x, end + 1), 581) && ladder(at(x, end + 2), 589) && open(at(x, end + 3));
    platform(scene, x, z + 1, rows, cut);
    for (let v = z + 1; v <= end; v++) {
      for (let u = x - 2; u <= x + 2; u++) {
        sink(u, v);
        if (deck(at(u, v))) landings.add(v * width + u);
      }
    }
    for (let u = x - 2; u <= x + 2; u++) {
      if ([579, 582, 583].some((n) => key(at(u, end + 1), n))) sink(u, end + 1);
    }
    if (cut) {
      sink(x, end + 1);
      sink(x, end + 2);
    }
  }

  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const left = x,
        kind = course(at(x, z), at(x, z + 1));
      let depth;
      if (rope(at(x, z))) {
        while (rope(at(x, z))) x++;
        if (
          !landings.has(z * width + left - 1) ||
          !landings.has(z * width + x) ||
          !key(at(left - 1, z), 575) ||
          !key(at(x, z), 571)
        )
          continue;
        depth = 1;
      } else if (kind) {
        while (course(at(x, z), at(x, z + 1)) === kind) x++;
        const ends = { 112: [529, 766], 114: [763], 115: [751] }[kind];
        const far = { 112: [533, 766], 114: [764], 115: [751] }[kind];
        if (
          !ends.some((n) => key(at(left, z), n)) ||
          !far.some((n) => key(at(x - 1, z), n)) ||
          !cells.slice(z * width + left, z * width + x).some((c) => c.behavior === kind && c.elevation === 15)
        )
          continue;
        depth = 2;
      } else {
        x++;
        continue;
      }
      for (let u = left; u < x; u++) {
        for (let v = z; v < z + depth; v++) sink(u, v);
        if (depth === 1 && key(at(u, z + 1), 580)) sink(u, z + 1);
      }
      span(scene, left, x, z, depth, gap);
    }
  }

  // Join like ground into short strips. Shade banks in broad patches and
  // space crowns by the available width of each continuous stand.
  function surface(x, z) {
    const c = at(x, z);
    if (!c) return;
    if (low.has(z * width + x)) return 0x275448;
    if ([16, 19, 21].includes(c.behavior)) return 0x509aab;
    if (c.behavior === 22) return 0x83bcb0;
    if (c.behavior === 3 || c.behavior === 9) return 0x63994c;
    if (
      c.collision &&
      !reserved(x, z) &&
      (["General/198", "General/199"].includes(c.key) || key(c, 518) || key(c, 554))
    )
      return 0x427b49;
    if (c.key.startsWith("Fortree/") && c.elevation === 3 && !c.collision) return 0xd4ba7b;
    return 0x99bf64;
  }
  const ground = group(scene, "grove", 0, 0);
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const start = x,
        color = surface(x++, z);
      while (x < width && x - start < 8 && surface(x, z) === color) x++;
      const y = color === 0x275448 ? -1.4 : 0;
      const grass = island && (color === 0x99bf64 || color === 0x63994c);
      const bed = sculpt(
        ground,
        new BoxGeometry(x - start, 1.5, 1, grass ? x - start : 1),
        color,
        (start + x - 1) / 2,
        y - 0.75,
        z,
        1,
      );
      if (grass) meadow(bed, surface);
      if (color === 0x427b49) {
        for (let u = start; u < x;) {
          const seed = noise(u, z),
            size = Math.min(x - u, 1.1 + seed * 0.9);
          plant(ground, u + (size - 1) / 2, 0.25 + seed * 0.34, z, size * 0.53, seed, true);
          u += size;
        }
      } else if (color === 0x63994c) {
        for (let u = start + 0.2; u < x; u += 1.18) {
          const seed = noise(u, z);
          if (!reserved(Math.floor(u), z))
            plant(ground, u - 0.24, 0.065, z + 0.42 * (seed - 0.5), 0.19 + seed * 0.14, seed);
        }
      }
    }
  }
}
