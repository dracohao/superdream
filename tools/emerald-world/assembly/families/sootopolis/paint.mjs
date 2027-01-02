import { BoxGeometry, Color, Float32BufferAttribute, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const shallows = new Set([152, 154, 176, 177, 178, 184, 186, 192, 194, 195, 196, 203, 204]);
const falls = new Set([179, 185, 187, 188]);
const pool = new Set([617, 633, 642, 643, 644, 645, 646, 647, 653, 655]);
const rim = new Set([645, 646, 647, 653, 655]);
const between = (n, a, b) => n >= a && n <= b;

function surface(c) {
  const n = c.word & 1023;
  const local = c.key === "Sootopolis/" + n;
  if (!local && c.key !== "General/" + n) throw Error("Unexpected bank " + c.key);
  if (local && n === 654 && c.behavior === 20 && c.layer === 1 && c.elevation === 1 && !c.collision)
    return "deep";
  if (!local && falls.has(n) && c.behavior === 19) return "fall";
  if (c.behavior === 16 && (local ? pool : shallows).has(n)) {
    if (c.collision) return "wash";
    if (c.elevation === 1) return rim.has(n) ? "rim" : "lake";
  }
  if (!local && (n === 1 || n === 3 || c.behavior === 12)) return "grass";
  return "stone";
}

// Grow identical horizontal intervals south while both dimensions fit a local patch.
function rectangles(grid, w, visit) {
  const used = new Set();
  for (let i = 0; i < grid.length; i++) {
    const kind = grid[i];
    if (!kind || used.has(i)) continue;
    const x = i % w,
      z = Math.floor(i / w);
    const matches = (j) => grid[j] === kind && !used.has(j);
    let a = 1,
      b = 1;
    while (a < 5 && x + a < w && matches(i + a)) a++;
    rows: while (b < 5) {
      for (let j = 0; j < a; j++) if (!matches(i + b * w + j)) break rows;
      b++;
    }
    for (let v = 0; v < b; v++) for (let u = 0; u < a; u++) used.add(i + v * w + u);
    visit(kind, x + (a - 1) / 2, z + (b - 1) / 2, a, b);
  }
}

export function paint(reading, scene) {
  const { cells, width: w, height: h, actors, exits, border } = reading;
  scene.userData.indoor = false;
  const reserved = new Set([...actors, ...exits].map((p) => p.x + w * p.z));
  const inside = (x, z) => between(x, 0, w - 1) && between(z, 0, h - 1);
  const at = (x, z) => (inside(x, z) ? cells[x + w * z] : border[(x & 1) + 2 * (z & 1)]);
  const ground = cells.map(surface);
  const wet = (x, z) => {
    const s = inside(x, z) ? ground[x + w * z] : surface(at(x, z));
    return s !== "grass" && s !== "stone";
  };
  function block(name, color, x, z, a, b, bottom, top) {
    const mesh = sculpt(scene, new BoxGeometry(a, top - bottom, b), color, x, (bottom + top) / 2, z);
    mesh.name = name;
    return mesh;
  }

  // Shared corner samples keep the lake continuous across batch cuts. Fade
  // from chalky shallows into blue, with a separate submerged lip at the dive.
  function lakeColor(x, z) {
    let shore = 4,
      depth = 0,
      lip = 0;
    for (let v = z - 4; v < z + 4; v++)
      for (let u = x - 4; u < x + 4; u++) {
        if (!wet(u, v)) shore = Math.min(shore, Math.hypot(u + 0.5 - x, v + 0.5 - z));
        if (inside(u, v) && between(u, x - 1, x) && between(v, z - 1, z)) {
          const s = ground[u + w * v];
          if (s === "deep") depth++;
          if (s === "rim") lip++;
        }
      }
    return new Color(0x72d9cc)
      .lerp(new Color(0x237fb3), Math.min(1, shore / 4))
      .lerp(new Color(0x266f9f), lip / 4)
      .lerp(new Color(0x113967), Math.sqrt(depth / 4));
  }

  rectangles(ground, w, (kind, x, z, a, b) => {
    const dry = kind === "grass" || kind === "stone";
    const plane = new PlaneGeometry(a, b, dry ? 1 : a, dry ? 1 : b).rotateX(-Math.PI / 2);
    if (!dry) {
      const colors = [];
      for (let v = 0; v <= b; v++)
        for (let u = 0; u <= a; u++)
          lakeColor(x - (a - 1) / 2 + u, z - (b - 1) / 2 + v).toArray(colors, colors.length);
      plane.setAttribute("color", new Float32BufferAttribute(colors, 3));
    }
    const tint = kind === "grass" ? 0x9cc679 : kind === "stone" ? 0xe6deca : 0xffffff;
    sculpt(scene, plane, tint, x, dry ? 0 : -0.055, z, 1).name = kind;
  });

  const relief = cells.map((c, i) => {
    if (reserved.has(i)) return;
    const x = i % w,
      z = Math.floor(i / w),
      n = c.word & 1023;
    const side = (dx) => at(x + dx, z).collision;
    if (ground[i] === "fall" && wet(x, z + 1) && ground[i + w] !== "fall") return "spray";
    if (ground[i] === "wash") return "shelf";
    if (wet(x, z)) {
      if (!wet(x, z - 1)) return "north foam";
      if (!wet(x, z + 1)) return "south foam";
      if (!wet(x - 1, z)) return "west foam";
      if (!wet(x + 1, z)) return "east foam";
      if (ground[i] === "lake" && (x * 37 + z * 53 + x * z * 7) % 41 === 0) return "ripple";
      return;
    }
    if (!c.collision) {
      if (
        c.elevation === 3 &&
        c.behavior === 0 &&
        c.layer === 0 &&
        ((c.key === "Sootopolis/580" && side(-1) && (side(1) || at(x + 1, z).key === "Sootopolis/581")) ||
          (c.key === "Sootopolis/581" && side(1) && at(x - 1, z).key === "Sootopolis/580"))
      )
        return "stairs";
      return;
    }
    if (c.key.startsWith("General/")) {
      if (between(n, 468, 487)) return "grove";
      if (between(n, 48, 98) || between(n, 435, 461)) return "house";
      return "bank";
    }
    if (n === 729 && c.elevation === 0) return "plateau";
    if (between(n, 720, 738) || [747, 748, 749, 755, 763, 765].includes(n))
      return n === 728 || n === 730 || n === 755 ? "side" : "face";
    if (between(n, 513, 543) || [547, 548, 549, 551, 555, 556, 557, 559].includes(n)) return "house";
    if (between(n, 576, 578) || n === 582 || n === 583) return "rail";
    return "bank";
  });

  rectangles(relief, w, (kind, x, z, a, b) => {
    const course = (color, lo, hi, inset = 0) => block(kind, color, x, z, a - inset, b - inset, lo, hi);
    if (kind.endsWith("foam")) {
      const dx = kind === "west foam" ? -1 : kind === "east foam" ? 1 : 0;
      const dz = kind === "north foam" ? -1 : kind === "south foam" ? 1 : 0;
      // Keep each contact on its own edge even on narrow channels.
      for (let i = 0; i < (dx ? a : b); i++)
        block(
          kind,
          0xb7eee0,
          x + dx * (a / 2 - i - 0.04),
          z + dz * (b / 2 - i - 0.04),
          dx ? 0.08 : a,
          dz ? 0.08 : b,
          -0.055,
          0,
        );
    } else if (kind === "ripple" || kind === "spray") {
      const span = kind === "spray" ? a - 0.04 : 0.38;
      block(kind, 0xc3f4ed, x, z + 0.28, span, 0.058, -0.055, -0.039);
      block(kind, 0x85dfdf, x + 0.09, z + 0.13, span * 0.58, 0.035, -0.055, -0.04);
    } else if (kind === "stairs") {
      for (let j = 0; j < 4 * b; j++) {
        const front = z - b / 2 + (j + 1) / 4,
          rise = 0.014 + 0.085 * (1 - j / (4 * b));
        block(kind, 0xbaa995, x, front - 0.125, a, 0.25, 0, rise);
        block("nosing", 0xfff4d9, x, front - 0.06, a, 0.12, rise, rise + 0.012);
      }
    } else if (kind === "house") {
      // Pull the wall back just enough for the shaded doorway to fit
      // entirely north of the warp, even on a narrow facade.
      const setback = exits.some((p) => p.z === z + (b + 1) / 2 && Math.abs(p.x - x) < a / 2) ? 0.04 : 0;
      block(kind, 0xf6edd7, x, z - setback / 2, a, b - setback, 0, 1.04);
      course(0x426582, 1.04, 1.13);
      course(0x729bb1, 1.13, 1.28, 0.065);
    } else if (kind === "grove") {
      course(0x427567, 0, 0.49, 0.04);
      course(0x70a570, 0.49, 0.72, 0.28);
    } else if (kind === "rail" || kind === "bank" || kind === "shelf") {
      const top = kind === "rail" ? 0.4 : kind === "shelf" ? 0.075 : 0.22;
      course(0x9d9e96, kind === "shelf" ? -0.055 : 0, top - 0.06);
      course(0xefe3c6, top - 0.06, top, 0.04);
    } else {
      const top = kind === "plateau" ? 0.94 : kind === "side" ? 0.62 : 0.74;
      course(0x938f87, 0, 0.115);
      course(0xcac0ad, 0.115, top - 0.17);
      course(0xe2d6be, top - 0.17, top - 0.11, 0.045);
      // A sloping sunlit arris softens the exposed edge of each stratum.
      const cap = course(0xfff2d5, top - 0.11, top).geometry;
      const pos = cap.attributes.position;
      for (let j = 0; j < pos.count; j++) {
        if (pos.getY(j) > 0 && pos.getZ(j) > 0) pos.setZ(j, pos.getZ(j) - 0.08);
      }
      cap.computeVertexNormals();
    }
  });

  // Set the dark recess behind the threshold. Both jambs stay on solid cells.
  for (const { x, z } of exits) {
    const c = at(x, z);
    if (c.behavior !== 105 && c.key !== "Sootopolis/545") continue;
    const clear = (u, v) => inside(u, v) && at(u, v).collision && !reserved.has(u + w * v);
    if (!clear(x, z - 1) || !clear(x - 1, z) || !clear(x + 1, z)) continue;
    const cave = c.behavior === 96;
    block("recess", 0x26384a, x, z - 0.516, 0.98, 0.02, 0, cave ? 0.72 : 1);
    for (const sign of [-1, 1])
      block("jamb", cave ? 0xe6d5ae : 0xfff9df, x + sign * 0.61, z + 0.33, 0.2, 0.31, 0, cave ? 0.88 : 1.16);
  }
}
