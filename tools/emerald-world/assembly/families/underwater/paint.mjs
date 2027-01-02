import { basin } from "./basin.mjs";
import { underwaterIndoor } from "../../ambience/lighting.mjs";
import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial } from "three";

// Separate faces keep the shelf lip crisp under the native directional light.
function surface(name) {
  const xyz = [],
    rgb = [],
    indices = [];
  return {
    triangle(a, b, c, first, second, third) {
      const n = xyz.length / 3;
      xyz.push(...a, ...b, ...c);
      for (const tint of [first, second, third]) rgb.push(tint.r, tint.g, tint.b);
      indices.push(n, n + 1, n + 2);
    },
    quad(a, b, c, d, first, second, third, fourth) {
      const n = xyz.length / 3;
      xyz.push(...a, ...b, ...c, ...d);
      for (const tint of [first, second, third, fourth]) rgb.push(tint.r, tint.g, tint.b);
      indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
    },
    add(scene) {
      if (!indices.length) return;
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(xyz, 3));
      g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
      g.setIndex(indices);
      const mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true }));
      mesh.name = name;
      mesh.userData.fieldMaterial = 1;
      scene.add(mesh);
    },
  };
}

const wash = (x, z) => 0.5 + 0.28 * Math.sin(0.73 * x + 0.34 * z) + 0.22 * Math.cos(0.23 * x - 0.91 * z);
const mix = (a, b, t) => new Color(a).lerp(new Color(b), t);

// Cover changes independently of weed. Leave the hull and its conversation
// targets to SurfRide, even where the hull footprint has collision.
function bed({ key, behavior, layer, collision, elevation }, reserved = false) {
  if (!key.startsWith("Underwater/")) throw Error("Unexpected reef bank " + key);
  const hull = /^Underwater\/(73[6-9]|74[0-7])$/.test(key);
  if (reserved || hull || [96, 108, 109].includes(behavior)) return "opening";
  if (collision) return "reef";
  if (behavior === 18 && key === "Underwater/552") return "pool";
  if (layer === 0 && behavior === 42 && key === "Underwater/641") return "shadeGrass";
  if (layer === 1 && behavior === 34 && key === "Underwater/513") return "grass";
  if (layer === 0 && behavior === 25) return "shade";
  if (layer === 1 && /^Underwater\/(69[0-9]|7[0-2][0-9]|73[0-2])$/.test(key)) return "stone";
  return elevation === 0 ? "silt" : "sand";
}

const colors = {
  pool: [0x327da1, 0x7bdcd1],
  opening: [0x286282, 0x418ea1],
  shade: [0x204466, 0x336687],
  shadeGrass: [0x164961, 0x286d76],
  grass: [0x26777c, 0x58aca0],
  stone: [0x41677e, 0x658d98],
  silt: [0x376782, 0x59979f],
  sand: [0x438ba0, 0x88c9bd],
};

// Two staggered threads of light, tapering well inside the open run.
function current(sheet, x, z, length, tint) {
  for (const lane of [-1, 1]) {
    let previous;
    for (let i = 0; i <= 6; i++) {
      const t = i / 6,
        u = x + length * (0.5 + 0.05 * lane + (t - 0.5) * (lane > 0 ? 0.8 : 0.52));
      const v = z + 0.12 * lane + 0.085 * Math.sin(2 * u + z);
      const w = 0.004 + 0.026 * Math.sin(t * Math.PI);
      const next = [
        [u, 0.009, v - w],
        [u, 0.009, v + w],
      ];
      if (previous) sheet.quad(...previous, next[1], next[0], tint, tint, tint, tint);
      previous = next;
    }
  }
}

// Bent, edge-lit blades stay on the margins of the lane.
function tuft(sheet, x, z, light) {
  for (let i = -1; i <= 1; i++) {
    const h = 0.16 + 0.23 * wash(7 * x + i, 9 * z);
    const root = x + i * 0.072,
      tip = root + i * 0.055 + h * 0.27;
    const a = [root - 0.035, 0, z],
      b = [root + 0.035, 0, z];
    const c = [tip + 0.018, h * 0.58, z - 0.05],
      d = [tip - 0.045, h * 0.58, z - 0.05];
    const mid = mix(0x177474, 0x45ae87, light);
    const base = new Color(0x124a59),
      highlight = mix(0x60b696, 0xb6db89, light);
    sheet.quad(a, b, c, d, base, base, mid, mid);
    sheet.quad(d, c, [tip + 0.021, h, z - 0.13], [tip + 0.009, h, z - 0.13], mid, mid, highlight, highlight);
  }
}

export function paint(reading, scene) {
  const { width, height, cells, border, actors, exits, connections } = reading;
  const passage = reading.id === "24.69";
  const vent = reading.id === "24.101";
  const chamber = reading.id === "24.70";
  if (vent) scene.name = "Underwater Marine Cave";
  if (chamber) scene.name = "Underwater Sealed Chamber";
  if (passage) scene.name = "Underwater Route 134";
  const daylight = connections.some((c) => c.direction === "emerge");
  scene.userData.indoor = underwaterIndoor(reading);
  const clear = new Set([...actors, ...exits].map(({ x, z }) => x + "," + z));
  const beds = cells.map((c, i) => bed(c, clear.has((i % width) + "," + Math.floor(i / width))));
  if (vent || chamber || passage) return basin(reading, scene, beds, { vent, chamber, passage });
  const rim = border.map((c) => bed(c));
  const at = (x, z) =>
    x < 0 || z < 0 || x >= width || z >= height ? rim[(x & 1) + 2 * (z & 1)] : beds[z * width + x];
  const reef = surface("Reef"),
    floor = surface("Seabed");
  const kelp = surface("Kelp"),
    glints = surface("Current");

  // Follow the folded strata in the source cliffs. The face of the sealed
  // wall shares the same course as the stones on either side.
  const code = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x].word & 1023 : 0);
  const brow = (k) => [518, 519, 539, 541, 542, 543, 624].includes(k);
  const profiles = new Map();
  function corner(x, z) {
    const index = z * (width + 1) + x;
    if (profiles.has(index)) return profiles.get(index);
    const nw = +(at(x - 1, z - 1) === "reef"),
      ne = +(at(x, z - 1) === "reef");
    const sw = +(at(x - 1, z) === "reef"),
      se = +(at(x, z) === "reef");
    const count = nw + ne + sw + se,
      deep = count === 4;
    const u = x - 0.5,
      v = z - 0.5;
    const light = wash(u, v),
      fold = wash(3 * u, 2 * v);
    const crest = brow(code(x, z)) || brow(code(x - 1, z));
    const h = deep
      ? 0.65 + 0.31 * light + 0.22 * fold + (crest ? 0.36 : 0)
      : 0.38 + 0.18 * light + 0.11 * fold;
    // Leave the foot exactly on the collision boundary. Cut back the
    // shoulder into solid rock, holding inside corners at the grid joint.
    const cut = count === 3 ? 0 : (0.09 + 0.16 * fold) / Math.min(2, count);
    const dx = deep ? 0.38 * (fold - 0.5) : cut * (ne + se - nw - sw);
    const dz = deep ? 0.38 * (wash(2 * v, 3 * u) - 0.5) : cut * (sw + se - nw - ne);
    const point = (t, r) => [u + dx * r, h * t, v + dz * r];
    const top = point(1, 1);
    const tone = vent ? mix(0x151c39, 0x494869, light) : mix(0x152e52, 0x367393, light);
    const lip = vent ? mix(0x435371, 0xc18065, fold) : mix(0x306687, 0x8bc6af, fold);
    if (!deep) tone.lerp(lip, 0.74);
    else if (crest) tone.lerp(lip, 0.48);
    else tone.multiplyScalar(0.58 + 0.55 * fold);
    const profile = {
      top,
      tone,
      lip,
      foot: point(0, 0),
      seam: point(0.31 + 0.26 * fold, 0.43),
      rim: point(0.74 + 0.17 * light, 0.16),
    };
    profiles.set(index, profile);
    return profile;
  }

  // Fluted plates grow from a common root on the cap diagonal.
  function coral([x, y, z], size, lean) {
    const root = new Color(0x592f54);
    let last;
    for (let i = -3; i <= 3; i++) {
      const t = i * 0.42,
        flute = i % 2 === 0;
      const r = size * (flute ? 0.87 : 1);
      const tip = [
        x + r * Math.sin(t + lean),
        y + r * (0.32 + 0.78 * Math.cos(t + lean)),
        z + r * (flute ? -0.24 : -0.08),
      ];
      const base = [x + 0.05 * size * i, y - 0.12, z];
      const edge = flute ? new Color(0xbf5362) : new Color(0xf9ad83);
      if (last) reef.quad(last.base, base, tip, last.tip, root, root, edge, last.edge);
      last = { base, tip, edge };
    }
  }

  const fanAt = (key, light) => passage && (key === 540 || (key === 538 && light < 0.08));
  function bedding(x, z) {
    if (x <= 0 || z <= 0 || x >= width - 1 || z >= height - 1 || at(x, z) !== "reef") return -1;
    if (fanAt(code(x, z), wash(x, z))) return -1;
    if (at(x - 1, z) !== "reef") return 0;
    if (at(x, z + 1) !== "reef") return 1;
    if (at(x + 1, z) !== "reef") return 2;
    if (at(x, z - 1) !== "reef") return 3;
    const key = code(x, z);
    if (key === 542 || key === 624) return 1;
    if (key === 530) return 0;
    if (key === 532) return 2;
    return -1;
  }

  function shelf(x, z) {
    const p = [corner(x, z), corner(x, z + 1), corner(x + 1, z + 1), corner(x + 1, z)];
    const sides = [at(x - 1, z), at(x, z + 1), at(x + 1, z), at(x, z - 1)];
    const light = wash(x, z);
    const cap = vent ? mix(0x30243e, 0x80505a, light) : mix(0x1b3758, 0x39798b, light);
    const key = code(x, z);
    // Split the cap along its bedding plane. Exposed cuts carry a thin
    // pale crust, with darker shale immediately behind the broken edge.
    const edge = bedding(x, z);
    const dx = edge === 1 ? 1 : edge === 3 ? -1 : 0;
    const dz = edge === 0 ? 1 : edge === 2 ? -1 : 0;
    const left = edge >= 0 && bedding(x - dx, z - dz) === edge;
    const right = edge >= 0 && bedding(x + dx, z + dz) === edge;
    if (left || right) {
      const [a, b, c, d] = p.slice(edge).concat(p.slice(0, edge));
      const split = (l, r, joined) => {
        if (!joined) return { point: l.top, shale: l.tone };
        const w = wash(2 * l.top[0], 3 * l.top[2]);
        const t = 0.09 + 0.32 * w;
        const point = l.top.map((v, i) => v + (r.top[i] - v) * t);
        const tone = l.tone.clone().lerp(r.tone, t);
        point[1] += 0.045 + 0.11 * w;
        const mineral = vent ? 0xcb825f : 0xa1cdb1;
        const crust = tone.clone().lerp(new Color(mineral), 0.12 + 0.54 * w);
        const shale = tone.multiplyScalar(0.36 + 0.32 * w);
        return { point, crust, shale };
      };
      const e = split(a, d, left),
        f = split(b, c, right);
      // Taper into a shared corner so even a broken vein is watertight.
      if (!left) reef.triangle(a.top, b.top, f.point, a.tone, b.tone, f.crust);
      else if (!right) reef.triangle(a.top, b.top, e.point, a.tone, b.tone, e.crust);
      else reef.quad(a.top, b.top, f.point, e.point, a.tone, b.tone, f.crust, e.crust);
      reef.quad(e.point, f.point, c.top, d.top, e.shale, f.shale, c.tone, d.tone);
    } else {
      reef.quad(...p.map((c) => c.top), ...p.map((c) => c.tone));
      if (fanAt(key, light)) {
        const root = (t) => p[0].top.map((v, i) => v + (p[2].top[i] - v) * t);
        coral(root(0.43), key === 540 ? 0.61 : 0.39, -0.19);
        if (key === 540) coral(root(0.68), 0.32, 0.39);
      }
    }
    sides.forEach((k, i) => {
      if (k === "reef") return;
      const a = p[i],
        b = p[(i + 1) % 4];
      const foot = new Color(0x0d1838),
        seam = new Color(0x132542);
      reef.quad(a.foot, b.foot, b.seam, a.seam, foot, foot, cap, cap);
      reef.quad(a.seam, b.seam, b.rim, a.rim, seam, seam, cap, cap);
      reef.quad(a.rim, b.rim, b.top, a.top, cap, cap, b.lip, a.lip);
    });
  }

  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const kind = at(x, z);
      if (kind === "reef") {
        shelf(x++, z);
        continue;
      }
      let end = x + 1;
      while (
        end < width &&
        at(end, z) === kind &&
        cells[z * width + end].elevation === cells[z * width + x].elevation
      )
        end++;
      for (let i = x; i < end;) {
        const j =
          chamber && kind === "stone" && end - i > 2
            ? Math.min(i + (i === x ? 1 : 5), end - 1)
            : Math.min(i + 5, end);
        const tint = (u, v) => {
          const light = wash(u, v);
          if (kind === "pool") return vent ? mix(0x174064, 0x49b7b8, light) : mix(0x185283, 0x67cdbd, light);
          if (chamber && kind === "sand") return mix(0x35637e, 0x6caeae, light);
          if (chamber && kind === "stone")
            return mix(0x2a5171, 0x548899, light).multiplyScalar(
              [at(u, v), at(u - 1, v), at(u, v - 1), at(u - 1, v - 1)].includes("reef") ? 0.69 : 1,
            );
          return mix(...colors[kind], light);
        };
        const shades = [tint(i, z), tint(i, z + 1), tint(j, z + 1), tint(j, z)];
        floor.quad(
          [i - 0.5, 0, z - 0.5],
          [i - 0.5, 0, z + 0.5],
          [j - 0.5, 0, z + 0.5],
          [j - 0.5, 0, z - 0.5],
          ...shades,
        );
        i = j;
      }
      if (kind === "grass" || kind === "shadeGrass") {
        for (let i = x; i < end; i++) {
          const wave = wash(4 * i, 3 * z);
          const side = at(i, z - 1) !== kind ? -1 : at(i, z + 1) !== kind ? 1 : 0;
          if (side || wave > 0.62)
            tuft(kelp, i + 0.24 * (wave - 0.5), z + (side || 1) * 0.3, kind === "grass" ? wave : wave * 0.5);
        }
      }
      if ((kind === "pool" || (daylight && kind === "sand")) && end - x >= 2) {
        for (let i = x; i + 1 < end; i += 6) {
          const light = wash(i, 2 * z);
          if (light > 0.48) current(glints, i - 0.5, z, Math.min(5, end - i), mix(0x80c6c9, 0xc4efe0, light));
        }
      }
      x = end;
    }
  }
  for (const part of [floor, reef, kelp, glints]) part.add(scene);
}
