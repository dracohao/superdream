import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  DodecahedronGeometry,
  PlaneGeometry,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const cube = new BoxGeometry(),
  stone = new DodecahedronGeometry(1);
const ground = new PlaneGeometry().rotateX(-Math.PI / 2);
const trunk = new CylinderGeometry(0.11, 0.17, 1, 6);
const between = (n, a, b) => n >= a && n <= b;
function grain(x, z, seed = 0) {
  let h = Math.imul(x + 37, 73856093) ^ Math.imul(z + 11, 19349663) ^ seed;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Bake into the existing field batches. Keep the shade on the same side
// of the island even when neighbouring crowns have different rotations.
function tint(g, sample) {
  const { position: p, normal: n } = g.attributes,
    rgb = [];
  for (let i = 0; i < p.count; i++) {
    const c = sample(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i));
    rgb.push(c.r, c.g, c.b);
  }
  return g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
}

// The sandstone rolls away at the exposed lip. Leave the base and
// both ends full width so the long courses still meet at their seams.
const cornice = new BoxGeometry(1, 1, 1, 1, 2);
const profile = cornice.attributes.position;
for (let i = 0; i < profile.count; i++)
  if (profile.getY(i) > 0 && profile.getZ(i) > 0) profile.setZ(i, 0.435);
cornice.computeVertexNormals();

function course(g, foot, face, rim) {
  const low = new Color(foot),
    middle = new Color(face),
    high = new Color(rim);
  return tint(g, (x, y, z, nx, ny) => {
    if (ny > 0.9) return middle.clone().lerp(high, z + 0.5);
    return low
      .clone()
      .lerp(ny > 0 ? high : middle, y + 0.5)
      .multiplyScalar(1 - 0.14 * nx);
  });
}
const bank = course(cube.clone(), 0x584450, 0xae7053, 0xd29969);
const seam = course(cube.clone(), 0x835045, 0xd79b68, 0xe8ba83);
const lip = course(cornice, 0x97634a, 0xc6ae89, 0xf2ce92);
const shelf = course(cube.clone(), 0x97634a, 0xc6ae89, 0xc6ae89);
const timber = course(cube.clone(), 0x543c38, 0xb36e42, 0xe7ad63);
const handrail = course(cube.clone(), 0x885137, 0xeeb976, 0xffe0a1);

// Separate the connected masonry from the fence, awning shadows and street trees.
function facade(n) {
  if (between(n, 648, 694) && n !== 679) return "hall";
  if (between(n, 48, 59) || n === 65 || n === 66 || n === 639) return "coral";
  if (between(n, 80, 83) || between(n, 88, 91) || [97, 98, 638].includes(n)) return "blue";
  if (between(n, 434, 453) || n === 461 || [712, 713, 720, 721, 722, 723].includes(n)) return "gym";
  if (
    (between(n, 8, 34) && ![13, 14, 15, 22, 23, 27].includes(n)) ||
    between(n, 585, 613) ||
    between(n, 624, 644)
  )
    return "lodge";
  if (between(n, 532, 583) && n !== 538) return "mill";
}

function classify(c) {
  const n = c.word & 1023;
  if (c.key !== (n < 512 ? "General/" : "Rustboro/") + n) throw Error("Unsupported bank or code " + c.key);
  const { behavior: b, layer, collision, elevation } = c;
  let floor = "grass",
    feature;
  if (b === 16 || b === 21) floor = elevation === 1 ? "sea" : "canal";
  else if (b === 22 || b === 43) floor = "shallows";
  else if (b === 33 || between(n, 275, 298) || [14, 15, 518, 519].includes(n)) floor = "sand";
  else if (b === 12 || between(n, 104, 169)) floor = "shale";
  else if (b === 2 && !layer) floor = "meadow";
  else if (n === 699 || n === 707 || n === 708 || n === 693 || b === 105) floor = "walk";
  else if (between(n, 760, 778) && n !== 764 && n !== 775) floor = "slate";
  else if (between(n, 515, 517) || (between(n, 782, 791) && n !== 789)) floor = "trail";

  if (collision) {
    if (between(n, 462, 501) && !layer && !b) feature = "wood";
    else if (b === 59 || b === 57 || b === 63) feature = "lip";
    else if (n === 538 && layer) feature = "lamp";
    else if (n === 614) feature = "pier";
    else if (b === 21 || between(n, 336, 410)) feature = "reef";
    else if (n === 22 || n === 23 || n === 198 || n === 199 || n === 329) feature = "hedge";
    else if (floor === "shale" || n === 182 || n === 190) feature = "quarry";
    else if (n === 775 || n === 790 || n === 517) feature = "hedge";
    else if (layer && (n === 679 || n >= 695)) feature = "rail";
    else feature = "rock";
  }
  return { n, floor, feature, elevation, wall: collision ? facade(n) : undefined };
}

const colors = {
  grass: [0x699e66, 0xc1dc79],
  meadow: 0x72af58,
  sand: 0xe7ce96,
  shale: 0xc0ad8e,
  trail: 0xcfb485,
  sea: [0x60c6bb, 0x286c92],
  canal: 0x59acb9,
  shallows: [0x43a79e, 0x91dbac],
  walk: 0xb1a89e,
  slate: 0x87999b,
};
const roofs = {
  hall: [4.65, 0x376273],
  mill: [3.25, 0x527983],
  gym: [2.8, 0x568574],
  coral: [2.35, 0xc55c45],
  blue: [2.35, 0x477bac],
  lodge: [2.22, 0xa56243],
};

export function paint(reading, scene) {
  const { width: w, height: h, cells, actors, exits, border } = reading;
  scene.userData.indoor = false;
  const map = cells.map(classify),
    rim = border.map(classify);
  const get = (x, z) => (x >= 0 && x < w && z >= 0 && z < h ? map[z * w + x] : undefined);
  const edge = (x, z) => get(x, z) ?? rim[(z & 1) * 2 + (x & 1)];
  for (const { x, z } of [...actors, ...exits]) {
    const c = get(x, z);
    if (c) {
      c.clear = true;
      c.wall = c.feature = undefined;
    }
  }
  const doors = exits.filter(({ x, z }) => {
    const c = cells[z * w + x];
    return [96, 105].includes(c?.behavior) && get(x, z - 1)?.wall;
  });
  scene.userData.buildings = doors.map(({ x, z }) => [x, z]);

  function shape(g, color, x, y, z, a, b, d, mat = 0) {
    const m = sculpt(scene, g, color, x, y, z, mat);
    m.scale.set(a, b, d);
    return m;
  }
  const box = (...args) => shape(cube, ...args);
  const plane = (color, x, z, a, d, y = 0) => shape(ground, color, x, y, z, a, 1, d, 1);
  function lump(color, x, y, z, a, b, d, foliage = false) {
    const turn = grain(Math.floor(x * 7), Math.floor(z * 5)) * 3;
    const cs = Math.cos(turn),
      sn = Math.sin(turn);
    const base = new Color(color);
    const shade = new Color(foliage ? 0x104043 : 0x473749);
    const tip = new Color(foliage ? 0xd5e967 : 0xffda97);
    const facets = tint(stone.clone(), (u, v, w, nx, ny, nz) => {
      const west = -(u * cs + w * sn),
        facing = -(nx * cs + nz * sn);
      const light = 0.46 * v + 0.24 * west + 0.28 * ny + 0.17 * facing;
      const c = base.clone().lerp(shade, Math.max(0, 0.32 - 0.76 * light));
      return c.lerp(tip, Math.max(0, light - 0.42) * 0.74);
    });
    const m = shape(facets, 0xffffff, x, y, z, a, b, d);
    m.rotation.y = turn;
    return m;
  }

  // A complete stepped plaza surround earns a single carved centerpiece.
  // Partial surrounds and event-occupied sections keep their low edge treatment.
  for (let z = 1; z < h - 1; z++)
    for (let x = 1; x < w - 1; x++) {
      const center = get(x, z);
      if (center.n !== 833) continue;
      const surround = [];
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const c = get(x + i, z + j);
          if (c.feature === "rail" && c.elevation === center.elevation && c.n === center.n + 8 * j + i)
            surround.push(c);
        }
      if (surround.length !== 9) continue;
      for (const c of surround) {
        c.floor = "slate";
        c.feature = undefined;
      }
      box(0x817970, x, 0.12, z, 2.76, 0.24, 2.76);
      box(0xd9c59f, x, 0.3, z, 2.48, 0.14, 2.48);
      box(0x699c99, x, 0.39, z, 2.16, 0.06, 2.16);
      shape(new CylinderGeometry(0.54, 0.79, 0.75, 8), 0xb19b81, x, 0.79, z, 1, 1, 1);
      lump(0x496f72, x, 1.63, z, 0.62, 0.8, 0.59);
      lump(0x82a99a, x - 0.24, 2.04, z + 0.1, 0.34, 0.51, 0.38);
    }

  // Maximal scan spans with an optional depth limit. Never join across a hole.
  function runs(key, depth, draw) {
    const keys = map.map(key);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (!k) continue;
      const x = i % w,
        z = Math.floor(i / w);
      let a = 1,
        d = 1;
      while (x + a < w && keys[i + a] === k && a < 12) a++;
      outer: while (d < depth && z + d < h) {
        for (let j = 0; j < a; j++) if (keys[i + d * w + j] !== k) break outer;
        d++;
      }
      for (let j = 0; j < d; j++) keys.fill(null, i + j * w, i + j * w + a);
      draw(x, z, a, d, map[i]);
    }
  }

  runs(
    (c) => c.floor + c.elevation,
    6,
    (x, z, a, d, { floor }) => {
      // A single colour ramp in world space survives T-junctions between
      // long and short spans. Interpolate in the archive's sqrt encoding.
      if (Array.isArray(colors[floor])) {
        const X = x + (a - 1) / 2,
          Z = z + (d - 1) / 2;
        const [north, south] = colors[floor].map((hex) => new Color(hex));
        const surface = tint(ground.clone(), (u, _, v) => {
          const t = (Z + v * d + 0.5) / h;
          const c = new Color();
          for (const k of ["r", "g", "b"])
            c[k] = ((1 - t) * Math.sqrt(north[k]) + t * Math.sqrt(south[k])) ** 2;
          return c;
        });
        shape(surface, 0xffffff, X, 0, Z, a, 1, d, 1);
      } else plane(colors[floor], x + (a - 1) / 2, z + (d - 1) / 2, a, d);
      if (floor === "walk" || floor === "slate") {
        for (let j = 0; j < d; j++) {
          // Offset the joints, keeping short cut stones at the kerb.
          for (let t = 0; t < a;) {
            const span = Math.min(a - t, t === 0 && (z + j) % 2 ? 1 : 2);
            const tint = grain(x + t, z + j) > 0.64;
            plane(
              floor === "walk" ? (tint ? 0xe3d7bf : 0xdaceb8) : tint ? 0xb7c6bf : 0xa9bbb8,
              x + t + (span - 1) / 2,
              z + j,
              span - 0.036,
              0.957,
              0.009,
            );
            t += span;
          }
        }
      }
    },
  );

  // Recess the entry one whole cell. All detailing stays inside the wall footprint.
  for (const { x, z } of doors) get(x, z - 1).entry = true;
  runs(
    (c) => c.wall && c.wall + c.elevation,
    10,
    (x, z, a, d, { wall }) => {
      const [height, roof] = roofs[wall],
        X = x + (a - 1) / 2,
        Z = z + (d - 1) / 2;
      box(0xe2c296, X, height / 2, Z, a, height, d);
      box(0x655750, X, height - 0.06, Z, a, 0.13, d);
      box(roof, X, height + 0.14, Z, a, 0.28, d);
      if (d >= 2 && a >= 3) {
        box(roof, X, height + 0.36, Z, a - 0.4, 0.18, d - 0.46);
        box(0xacc2b5, X, height + 0.46, Z, a - 0.63, 0.055, 0.14);
        if (wall === "mill" || wall === "hall") {
          box(0x98634e, x + 0.36, height + 0.64, z + 0.25, 0.45, 0.87, 0.48);
          box(0x604c43, x + 0.36, height + 1.08, z + 0.25, 0.55, 0.14, 0.58);
        }
      }
      for (let j = x; j < x + a; j++) {
        const front = z + d - 0.5,
          c = get(j, z + d - 1);
        if (get(j, z + d)?.wall === wall) continue;
        const panel = (color, y, width, b, offset = 0) =>
          box(color, j + offset, y, front + 0.015, width, b, 0.055);
        if (c.entry) {
          panel(0x433d42, 0.83, 0.92, 1.66);
          box(roof, j, 1.74, front + 0.055, 0.98, 0.16, 0.18);
        } else {
          panel(0x98725c, 0.19, 0.99, 0.38);
          if (j === x || j === x + a - 1) panel(0xb58668, height / 2, 0.17, height - 0.2);
        }
        for (let y = c.entry ? 2.32 : 1.04; y < height - 0.42; y += 1.28) {
          panel(0x704f43, y, 0.72, 0.83);
          box(
            grain(j, z, Math.round(y * 100)) > 0.78 ? 0xffdb89 : 0x467384,
            j,
            y,
            front + 0.06,
            0.56,
            0.64,
            0.05,
          );
          box(0xeed7ae, j, y, front + 0.1, 0.048, 0.66, 0.04);
          box(0xffdfad, j, y - 0.4, front + 0.08, 0.82, 0.09, 0.16);
        }
      }
    },
  );

  runs(
    (c) => !c.wall && c.feature === "wood" && "wood" + c.elevation,
    2,
    (x, z, a, d) => {
      box(0x255848, x + (a - 1) / 2, 0.16, z + (d - 1) / 2, a, 0.32, d);
      for (let t = 0; t < a;) {
        const span = Math.min(a - t, grain(x + t, z) > 0.76 ? 3 : 2);
        const X = x + t + (span - 1) / 2,
          Z = z + (d - 1) / 2,
          s = grain(x + t, z, 7151);
        const dense = edge(x + t, z - 1).feature === "wood" && edge(x + t, z + d).feature === "wood";
        const height = (dense ? 1.75 : 1.24) + s * 0.61,
          r = Math.min(span, d) * 0.46;
        shape(trunk, 0x715440, X, 0.63, Z, 1, 1.26, 1);
        lump(0x31684c, X, height * 0.65, Z, span * 0.49, height * 0.42, d * 0.49, true);
        lump(
          dense ? 0x448451 : 0x599c54,
          X + r * (s - 0.5) * 0.41,
          height * 0.87,
          Z,
          r,
          height * 0.43,
          r,
          true,
        );
        lump(
          s > 0.52 ? 0x7cb653 : 0x92bf64,
          X - r * 0.19,
          height * 1.09,
          Z - r * 0.1,
          r * 0.7,
          height * 0.28,
          r * 0.74,
          true,
        );
        t += span;
      }
    },
  );

  runs(
    (c) => !c.wall && c.feature && c.feature !== "wood" && c.feature + c.elevation,
    1,
    (x, z, a, d, { feature, elevation }) => {
      const X = x + (a - 1) / 2,
        s = grain(x, z);
      if (feature === "rail" || feature === "pier") {
        const vertical = a === 1 && (get(x, z - 1)?.feature === "rail" || get(x, z + 1)?.feature === "rail");
        shape(timber, 0xffffff, X, 0.32, z, vertical ? 0.36 : a, 0.64, vertical ? 1 : 0.36);
        shape(handrail, 0xffffff, X, 0.67, z, vertical ? 0.48 : a, 0.13, vertical ? 1 : 0.48);
        for (let j = 0; j < a; j += 3) shape(timber, 0xffffff, x + j, 0.42, z, 0.52, 0.84, 0.52);
      } else if (feature === "lamp") {
        for (let j = x; j < x + a; j++) {
          box(0x40595a, j, 0.92, z, 0.115, 1.84, 0.115);
          box(0xffda87, j, 1.83, z, 0.35, 0.45, 0.35);
          box(0x40616a, j, 2.1, z, 0.48, 0.12, 0.48);
        }
      } else if (feature === "quarry" || feature === "lip") {
        const high = feature === "quarry",
          y = high ? (elevation === 1 ? 0.74 : 1.12) : 0.31;
        shape(bank, 0xffffff, X, y / 2, z, a, y, 0.99);
        shape(seam, 0xffffff, X, y * 0.76, z, a, y * 0.32, 1);
        let exposed = true;
        for (let j = x; j < x + a; j++) if (get(j, z + 1)?.feature === feature) exposed = false;
        shape(exposed ? lip : shelf, 0xffffff, X, y, z, a, 0.13, 0.98);
        for (let j = x; j < x + a; j++) {
          const v = grain(j, z);
          if (get(j, z + 1)?.feature !== feature) {
            box(0x755f55, j + v * 0.48 - 0.24, y * 0.41, z + 0.5, 0.045, y * 0.51, 0.02);
            if (v > 0.34) lump(0x82984a, j, y + 0.08, z + 0.26, 0.42, 0.115, 0.23, true);
          }
        }
      } else {
        for (let j = x; j < x + a; j++) {
          const hedge = feature === "hedge",
            reef = feature === "reef";
          lump(
            hedge ? 0x478453 : reef ? 0x607f7b : 0x998570,
            j,
            0.25,
            z,
            0.49,
            0.41 + 0.17 * grain(j, z),
            0.49,
            hedge,
          );
          if (hedge) lump(s > 0.5 ? 0x85b750 : 0x74a84d, j, 0.57, z, 0.42, 0.35, 0.42, true);
        }
      }
    },
  );

  for (const [i, c] of map.entries()) {
    if (c.clear || c.feature || c.wall) continue;
    const x = i % w,
      z = Math.floor(i / w),
      s = grain(x, z);
    if (c.floor === "meadow") {
      for (let j = 0; j < 3; j++)
        lump(
          j === 1 ? 0x98c84d : 0x559542,
          x + (j - 1) * 0.26,
          0.09,
          z + grain(x + j, z) * 0.5 - 0.25,
          0.115,
          0.18 + s * 0.13,
          0.1,
          true,
        );
    } else if (["sea", "canal", "shallows"].includes(c.floor)) {
      if (edge(x, z - 1).floor !== c.floor) plane(0xb3e2ce, x, z - 0.43, 1, 0.135, 0.012);
      else if (s > 0.88) plane(0x9bd6ca, x, z + 0.15, 0.29, 0.045, 0.012);
    }
  }
}
