import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const lapis = 0x296871,
  bronze = 0xb57139,
  gold = 0xffcf69;
const inside = (n, low, high) => low <= n && n <= high;

function surface(cell, reserved) {
  const [bank, code] = cell.key.split("/");
  if (bank !== "BattlePyramid") throw Error("Unexpected pyramid cell " + cell.key);
  const n = Number(code);
  const summit = inside(n, 568, 606) || inside(n, 632, 652) || inside(n, 656, 668);
  const sand = n === 653 || n === 654 || inside(n, 608, 628);
  const sky = [571, 579, 587, 595, 637, 645].includes(n) || inside(n, 603, 606);
  const color = sky
    ? 0x809ba7
    : sand
      ? 0xdab37b
      : summit
        ? cell.elevation === 6
          ? 0xf3d694
          : 0xe2b778
        : 0xe2c48e;
  let wall;
  if (cell.collision && !reserved && !sky) {
    if (sand && cell.behavior === 1 && cell.layer === 1) wall = "maze";
    else if (summit) wall = inside(n, 632, 668) ? "temple" : "terrace";
    else if (!sand) wall = n === 547 || n === 549 ? "rail" : "hall";
  }
  return { color, sky, wall, n, elevation: cell.elevation, behavior: cell.behavior };
}

// Soft contact at the foot of masonry. Interpolate back to full light before
// the walking line, even with walls on both sides of a single-cell passage.
function ground(scene, width, height, at) {
  const plane = new PlaneGeometry(width, height, width * 4, height * 4).rotateX(-Math.PI / 2);
  const p = plane.attributes.position,
    colors = [];
  const skyline = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (width - 1) / 2,
      z = p.getZ(i) + (height - 1) / 2;
    const base = new Color(0, 0, 0);
    let count = 0,
      shade = 0,
      sky = 0;
    for (let u = Math.round(x) - 1; u <= Math.round(x) + 1; u++) {
      for (let v = Math.round(z) - 1; v <= Math.round(z) + 1; v++) {
        const cell = at(u, v);
        if (!cell) continue;
        const dx = Math.max(0, Math.abs(u - x) - 0.5),
          dz = Math.max(0, Math.abs(v - z) - 0.5);
        if (!dx && !dz) {
          if (cell.sky) sky++;
          else base.add(new Color(cell.color));
          count++;
        }
        if (cell.wall) shade = Math.max(shade, 0.4 - Math.hypot(dx, dz) * 1.12);
      }
    }
    if (sky) {
      const air = new Color(0x507589).lerp(new Color(0xb2c9c6), Math.min(1, (z + 0.5) / height));
      if (sky === count) {
        colors.push(...air.toArray());
        continue;
      }
      // Split only the boundary vertices. Keep the terrace edge crisp against
      // the open sky without adding another layer beneath the playing surface.
      skyline.push([i, air]);
      count -= sky;
    }
    const grain = 0.035 * Math.sin(x * 1.4 + Math.sin(z * 1.9)) + 0.024 * Math.cos(z * 3 - x);
    colors.push(...base.multiplyScalar((1 + grain - shade) / count).toArray());
  }
  if (skyline.length) {
    const positions = Array.from(p.array),
      duplicates = new Map();
    for (const [i, air] of skyline) {
      duplicates.set(i, positions.length / 3);
      positions.push(p.getX(i), 0, p.getZ(i));
      colors.push(...air.toArray());
    }
    const indices = plane.index.array;
    for (let i = 0; i < indices.length; i += 6) {
      const tile = i / 6;
      if (!at(Math.floor(tile / 4) % width, Math.floor(tile / (16 * width))).sky) continue;
      for (let j = i; j < i + 6; j++) indices[j] = duplicates.get(indices[j]) ?? indices[j];
    }
    plane.setAttribute("position", new Float32BufferAttribute(positions, 3));
    plane.deleteAttribute("uv");
    plane.deleteAttribute("normal");
  }
  plane.setAttribute("color", new Float32BufferAttribute(colors, 3));
  sculpt(scene, plane, 0xffffff, (width - 1) / 2, 0, (height - 1) / 2, 1);
}

function stone(scene, x, z, w, d, y, h, color) {
  const g = new BoxGeometry(w, h, d);
  const p = g.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) {
    const value = p.getY(i) < 0 ? 0.42 : p.getZ(i) < 0 ? 0.68 : 1;
    colors.push(value, value, value);
  }
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return sculpt(scene, g, color, x, y + h / 2, z);
}

// Indexed, flat-cut facets. Each face follows the stone perimeter, with the
// first edge running east along the north side. The brush batches by material.
function facets(scene, x, z, field = 0) {
  const positions = [],
    colors = [],
    indices = [];
  function face(points, tint, bottom) {
    const start = positions.length / 3;
    for (const [u, y, v] of points) {
      positions.push(u, y, v);
      colors.push(...new Color(bottom && y === points[0][1] ? bottom : tint).toArray());
    }
    for (let i = 2; i < points.length; i++) indices.push(start, start + i - 1, start + i);
  }
  function finish() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    sculpt(scene, g, 0xffffff, x, 0, z, field);
  }
  return { face, finish };
}

const ink = 0x21414a,
  jade = 0x45928b,
  ivory = 0xffe1a3,
  umber = 0x804337;

// Cut paired rays from two shades of alloy. The same wheel is laid into
// the hall pavement and set half above the sill on the summit facade.
function wheel(face, point, half) {
  const polar = (i, r) => point(Math.cos((i * Math.PI) / 12) * r, Math.sin((i * Math.PI) / 12) * r);
  for (let i = 0; i < (half ? 12 : 24); i++) {
    const a = (r) => polar(i, r),
      b = (r) => polar(i + 1, r);
    face([a(0.94), a(1), b(1), b(0.94)], bronze);
    face([a(0.86), a(0.94), b(0.94), b(0.86)], i % 3 ? gold : ivory);
    const tip = polar(i + 0.5, i % 2 ? 0.58 : 0.8);
    face([a(0.31), a(0.86), tip], lapis);
    face([tip, a(0.86), b(0.86)], ink);
    face([tip, b(0.86), b(0.31)], lapis);
    face([a(0.31), tip, b(0.31)], i % 2 ? jade : gold);
    face([a(0.22), a(0.31), b(0.31), b(0.22)], umber);
    face([point(0, 0), a(0.22), b(0.22)], i < 12 ? gold : bronze);
  }
}

function masonry(scene, cell, x, z, w, d, exposed, besideStair) {
  const kind = cell.wall;
  const height = { maze: 0.72, terrace: 0.29, temple: 1.52, rail: 0.42, hall: 1.04 }[kind];
  const maze = kind === "maze",
    rail = kind === "rail",
    temple = kind === "temple";
  const { face, finish } = facets(scene, x, z);
  const length = Math.max(w, d),
    end = length / 2;
  // Rotate the whole section, including its tooling, down the long axis.
  const point = (u, y, v) => (w >= d ? [u, y, v] : [-v, y, u]);
  const bays = Math.ceil(length / 2);
  const roofRow = Math.floor((cell.n - 632) / 8);
  const offset = length > 4 && (w > d ? z : x) % 2 ? 0.45 : 0;
  const joint = (i) => (length * i) / bays - end + offset;
  function rim(inset, level, clip) {
    const a = end - inset,
      b = 0.5 - inset;
    const ring = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i <= bays; i++) {
        const k = side < 0 ? i : bays - i;
        const u = k === 0 ? clip - a : k === bays ? a - clip : joint(k);
        ring.push(point(u, level * height, side * b));
      }
      ring.push(point(-side * a, level * height, side * (b - clip)));
      ring.push(point(-side * a, level * height, -side * (b - clip)));
    }
    return ring;
  }
  function band(lo, hi, tint, foot) {
    for (let i = 0; i < lo.length; i++) {
      const j = (i + 1) % lo.length;
      face([lo[i], hi[i], hi[j], lo[j]], tint, foot);
    }
  }
  const plinth = rim(0.01, 0, 0.045),
    toe = rim(0.06, 0.21, 0.065);
  const neck = rim(0.105, 0.74, 0.065);
  const lip = rim(0.035, 0.82, 0.075),
    crown = rim(0.1, 1, 0.095);
  band(plinth, toe, 0xaf7042, 0x744335);
  band(toe, neck, rail ? jade : temple ? lapis : maze ? 0xc48654 : 0xe4a557, rail || temple ? ink : 0x985033);
  band(neck, lip, maze ? umber : ink);
  band(lip, crown, rail || temple ? jade : 0xffd48a, rail || temple ? lapis : 0xc6793d);

  // Close the coping in short spans so culling follows even the longest terrace.
  const b = bays + 3;
  const cap = rail || temple ? lapis : maze ? 0xe5b778 : 0xf3cc89;
  const dressed = !rail && !temple && !(kind === "terrace" && besideStair);
  const bed = (i) => (dressed && (i + Math.floor(x + z)) % 3 === 1 ? (maze ? 0xdbab70 : 0xeabf7e) : cap);
  for (let i = 0; i < bays; i++)
    face([crown[i], crown[b + bays - i], crown[b + bays - i - 1], crown[i + 1]], bed(i));
  for (const i of [bays, b + bays])
    face(
      [crown[i], crown[(i + 3) % crown.length], crown[i + 2], crown[i + 1]],
      bed(i === bays ? bays - 1 : 0),
    );

  function inlay(tint, points, rise = 0.004) {
    face(
      points.map(([u, v]) => point(u, height + rise, -v)),
      tint,
    );
  }
  const diamond = (u, a, b, tint, rise) =>
    inlay(
      tint,
      [
        [u - a, 0],
        [u, -b],
        [u + a, 0],
        [u, b],
      ],
      rise,
    );
  if (temple && w >= 5 && roofRow <= 3) {
    // A stepped pair of wings spanning the roof, widening toward the sill.
    const span = 0.46 + 0.42 * roofRow;
    for (const side of [-1, 1]) {
      const plume = (tint, points) =>
        inlay(tint, side === 1 ? points : points.reverse().map(([u, v]) => [-u, v]));
      plume(gold, [
        [span, -0.34],
        [span + 0.23, -0.34],
        [span - 0.19, 0.34],
        [span - 0.42, 0.34],
      ]);
      plume(jade, [
        [span + 0.36, -0.32],
        [end - 0.22, 0.16],
        [end - 0.22, 0.28],
        [span + 0.02, 0.12],
      ]);
    }
    if (roofRow === 0) diamond(0, 0.17, 0.19, ivory, 0.008);
  } else if (length === 1) {
    diamond(0, 0.29, 0.29, maze ? umber : bronze);
    diamond(0, 0.18, 0.18, temple || maze ? gold : jade, 0.008);
  } else if (rail || (kind === "terrace" && w > d && besideStair)) {
    const edge = end - 0.25;
    for (const side of [-1, 1]) {
      const cut = (points) =>
        inlay(
          rail ? gold : lapis,
          points.map(([u, v]) => [side * u, side * v]),
        );
      cut([
        [0.24, 0],
        [0.46, -0.075],
        [edge - 0.16, -0.038],
        [edge, 0],
        [edge - 0.16, 0.038],
        [0.46, 0.075],
      ]);
      cut([
        [0.08, 0.3],
        [0.34, 0.2],
        [edge - 0.14, 0.2],
        [edge - 0.24, 0.25],
      ]);
    }
    diamond(0, 0.24, 0.21, bronze);
    diamond(0, 0.14, 0.12, rail ? ivory : jade, 0.008);
  } else {
    // Recessed mortar and one dressed arris per joint. Leave broad beds
    // plain where several courses abut, particularly behind the hall.
    for (let i = 1; i < bays; i++) {
      const u = joint(i);
      inlay(0xbb824e, [
        [u - 0.02, -0.4],
        [u + 0.02, -0.4],
        [u + 0.02, 0.4],
        [u - 0.02, 0.4],
      ]);
      inlay(ivory, [
        [u + 0.02, -0.4],
        [u + 0.075, -0.4],
        [u + 0.04, 0.4],
        [u + 0.02, 0.4],
      ]);
    }
    if (length >= 3 && (maze || (kind === "hall" && exposed))) {
      for (const side of [-1, 1]) {
        const u = (end - 0.48) * side;
        diamond(u, 0.29, 0.19, maze ? bronze : lapis);
        diamond(u, 0.14, 0.09, gold, 0.008);
      }
    }
  }
  if (temple && w >= 3 && roofRow === 3) {
    // Match the batter of the middle course below the projecting cornice.
    wheel(
      face,
      (u, v) => [u * 1.24, (0.225 + 0.5 * v) * height, 0.44 - (0.045 * (0.015 + 0.5 * v)) / 0.53 + 0.004],
      true,
    );
  }
  finish();
}

function stairs(scene, x, z, exit) {
  if (exit) {
    stone(scene, x, z, 0.96, 0.96, 0, 0.012, gold);
    stone(scene, x, z, 0.82, 0.82, 0.012, 0.009, 0x183c47);
  }
  for (let i = 0; i < 4; i++) {
    stone(
      scene,
      x,
      z + (i - 1.5) * 0.18,
      0.4 + i * 0.09,
      0.122,
      exit ? 0.021 : 0,
      0.006 + i * 0.003,
      exit ? (i ? 0x8ed1be : lapis) : bronze,
    );
  }
}

export function paint(reading, scene) {
  scene.userData.indoor = true;
  const { width, height, actors, exits } = reading;
  const occupied = new Set(
    [...actors, ...exits]
      .filter((p) => p.x >= 0 && p.x < width && p.z >= 0 && p.z < height)
      .map((p) => p.x + width * p.z),
  );
  const cells = reading.cells.map((c, i) => surface(c, occupied.has(i)));
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[x + z * width] : null);
  ground(scene, width, height, at);

  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const cell = at(x, z);
      if (!cell.wall) {
        const { n, behavior } = cell;
        if (n === 654 && behavior === 13 && !occupied.has(x + width * z)) stairs(scene, x, z, true);
        const left = at(x - 1, z),
          right = at(x + 1, z);
        const hallSteps = n === 548 && left?.n === 547 && right?.n === 549;
        const summitSteps = n === 593 && left?.wall === "terrace" && right?.wall === "terrace";
        if (hallSteps || summitSteps) stairs(scene, x, z, false);
        if (n === 705) {
          const pavement = facets(scene, x, z + 2, 1);
          wheel(pavement.face, (u, v) => [1.36 * u, 0.003, -1.36 * v], false);
          // Taper the brass setting into the two sides of the entrance hall.
          for (const side of [-1, 1]) {
            const line = (tint, points) =>
              pavement.face(
                points.map(([u, v]) => [side * u, 0.003, -side * v]),
                tint,
              );
            line(bronze, [
              [1.42, -0.07],
              [4.42, 0],
              [1.42, 0.07],
            ]);
            line(lapis, [
              [1.37, 0.18],
              [3.7, 0.23],
              [1.22, 0.69],
            ]);
            line(gold, [
              [1.19, 0.76],
              [3.06, 0.48],
              [1.02, 0.97],
            ]);
            line(lapis, [
              [1.22, -0.69],
              [3.7, -0.23],
              [1.37, -0.18],
            ]);
            line(gold, [
              [1.02, -0.97],
              [3.06, -0.48],
              [1.19, -0.76],
            ]);
          }
          pavement.finish();
        }
        if (n === 708 && exits.some((p) => p.x === x && p.z === z))
          stone(scene, x, z, 0.92, 0.14, 0, 0.009, lapis);
        continue;
      }
      if (cell.used) continue;
      // Take the longer uninterrupted axis first. Turns start a new course.
      const joins = (c) => c && !c.used && c.wall === cell.wall && c.elevation === cell.elevation;
      let w = 1,
        d = 1;
      while (joins(at(x + w, z))) w++;
      while (joins(at(x, z + d))) d++;
      if (w >= d) d = 1;
      else w = 1;
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) at(x + i, z + j).used = true;
      const besideStair = at(x - 1, z)?.n === 593 || at(x + w, z)?.n === 593;
      masonry(scene, cell, x + (w - 1) / 2, z + (d - 1) / 2, w, d, !at(x, z + d)?.wall, besideStair);
    }
}
