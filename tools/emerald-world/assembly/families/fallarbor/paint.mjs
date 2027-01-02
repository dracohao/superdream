import { tunnel } from "./tunnel.mjs";
import { BoxGeometry, CylinderGeometry, DodecahedronGeometry, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const trails = new Set([744, 745, 746, 752, 753, 754, 760, 761, 762].map((n) => "Fallarbor/" + n));

const groves = new Map([
  ["Fallarbor/619", ["Fallarbor/620", "Fallarbor/627", "Fallarbor/628"]],
  ["Fallarbor/621", ["Fallarbor/622", "Fallarbor/629", "Fallarbor/630"]],
  ["General/468", ["General/469", "General/476", "General/477"]],
]);

const shade = new Set([
  ...groves.keys(),
  ...[...groves.values()].flat(),
  "Fallarbor/524",
  "Fallarbor/525",
  "Fallarbor/526",
  "Fallarbor/527",
]);

function surface(c) {
  if (c.behavior === 21 || c.behavior === 19) return "water";
  if (c.key === "Fallarbor/522" && c.behavior === 36) return "tuft";
  if (c.key === "General/13" && c.behavior === 2) return "grass";
  if (c.collision) {
    if (c.key === "General/3" && !c.layer && !c.behavior) return "sign";
    if (shade.has(c.key)) return "shade";
    return "stone";
  }
  if (!c.behavior && ((trails.has(c.key) && c.layer === 1) || (c.key === "Fallarbor/536" && !c.layer)))
    return "trail";
  if (c.key === "General/1" || c.key === "General/2") return "meadow";
  if (c.behavior === 12 || c.behavior === 33) return "grit";
  return "dust";
}

const colors = {
  water: 0x609eac,
  tuft: 0x939e8c,
  grass: 0x719257,
  shade: 0x586f58,
  trail: 0xd6bb99,
  meadow: 0x9eb876,
  grit: 0xbba48f,
  dust: 0xb9b09e,
  stone: 0x95857c,
  sign: 0xb1a08a,
};

const plane = new PlaneGeometry().rotateX(-Math.PI / 2);
const box = new BoxGeometry();
const stem = new CylinderGeometry(0.075, 0.14, 1, 7);
const crown = new DodecahedronGeometry(1);
function noise(x, z) {
  const v = Math.sin(x * 43.53 + z * 73.17 + 9.2) * 43758.5453;
  return v - Math.floor(v);
}

function orchard(scene, x, z, sheltered, silver) {
  const n = noise(x, z),
    h = 0.97 + 0.34 * n + (sheltered ? 0.28 : 0);
  const lean = sheltered ? 0.06 : 0.16;
  const foliage = silver ? [0x536965, 0x788b79, 0xa7ad95] : [0x405f50, 0x648455, 0x93a968];
  const trunk = sculpt(scene, stem, 0x705244, x, h * 0.5, z);
  trunk.name = "orchard";
  trunk.rotation.z = -lean;
  trunk.scale.y = h * 1.03;
  // A low windward skirt, a trailing fork and a light-catching shoulder.
  function lobe(dx, dy, dz, radius, tone) {
    const m = sculpt(scene, crown, foliage[tone], x + dx, h + dy, z + dz, 5);
    m.scale.set(radius, radius * (0.74 + n * 0.17), radius * 0.93);
    m.rotation.y = n * 4 + dy;
  }
  lobe(-0.12, -0.06, 0, 0.74, 0);
  lobe(0.36, 0.09, 0.14, 0.57, 1);
  lobe(-0.27, 0.23, -0.16, 0.55, 1);
  lobe(lean, 0.47, -0.07, 0.44 + 0.11 * n, 2);
}

// Each continuous lip gets a tapered deposit. Strands break up before corners.
function drift(scene, x, z, dx, dz, length) {
  const seed = noise(x + dx, z + dz);
  const steps = length * 3;
  const g = new PlaneGeometry(1, 1, steps, 1).rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const w = 0.012 + (0.08 + 0.14 * noise(seed, i)) * Math.sin(Math.PI * t);
    const u = -0.28 + t * (length - 0.44);
    p.setXYZ(i, u, 0, -w);
    p.setXYZ(i + steps + 1, u, 0, 0.025);
    if (i && i < steps && noise(i, seed) > 0.53) {
      const d = 0.44 - w - 0.08 * noise(seed, i + 1);
      sculpt(scene, plane, 0xeaded0, x + dx * d + dz * u, 0.009, z + dz * d - dx * u, 1).scale.set(
        0.026 + 0.046 * Math.abs(dz),
        1,
        0.026 + 0.046 * Math.abs(dx),
      );
    }
  }
  const m = sculpt(scene, g, 0xded2c3, x + dx * 0.47, 0.005, z + dz * 0.47, 1);
  m.rotation.y = Math.atan2(dx, dz);
  m.name = "ash";
}

export function paint({ id, width, height, cells, border, exits, actors }, scene) {
  scene.userData.indoor = false;
  const index = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? z * width + x : -1);
  const kind = cells.map(surface);
  const reserved = new Set();
  function clear(x, z) {
    reserved.add(index(x, z));
    reserved.add(index(x, z + 1));
  }
  for (const { x, z } of [...actors, ...exits]) clear(x, z);
  const events = new Set(reserved);
  kind.forEach((k, i) => {
    if (k === "sign") clear(i % width, Math.floor(i / width));
  });
  const open = (x, z) => !reserved.has(index(x, z)) && index(x, z) >= 0;
  if (id === "20.1") {
    scene.name = "Route 114 Fossil Maniacs Tunnel";
    return tunnel(scene, { width, height, cells, index, exits, actors });
  }
  const blocked = (x, z) => (cells[index(x, z)] ?? border[(z & 1) * 2 + (x & 1)]).collision;

  // Keep the door tile and its approach empty. A pair of inset timber
  // jambs distinguishes occupied fronts from the weathered banks.
  for (const { x, z } of exits) {
    if (cells[index(x, z)]?.behavior !== 105) continue;
    for (const side of [-1, 1]) {
      if (!open(x + side, z) || kind[index(x + side, z)] !== "stone") continue;
      const post = x + side * 0.61;
      sculpt(scene, box, 0x735548, post, 0.66, z + 0.38).scale.set(0.17, 1.32, 0.21);
      sculpt(scene, box, 0xc49566, post, 1.3, z + 0.38).scale.set(0.21, 0.13, 0.24);
      sculpt(scene, box, 0xdac5ac, post, 1.39, z + 0.38).scale.set(0.21, 0.05, 0.24);
    }
  }

  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const i = index(x, z),
        k = kind[i],
        c = cells[i];
      let n = 1;
      while (n < 5 && x + n < width && kind[i + n] === k && cells[i + n].elevation === c.elevation) n++;
      const center = x + (n - 1) / 2;
      sculpt(scene, plane, colors[k], center, 0, z, 1).scale.x = n;
      x += n;
    }
  }

  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const i = index(x, z),
        c = cells[i],
        k = kind[i];
      if (k === "sign" && !events.has(i) && cells[index(x, z + 1)]?.collision === 0) {
        sculpt(scene, box, 0x705444, x, 0.35, z).scale.set(0.12, 0.7, 0.12);
        sculpt(scene, box, 0x956847, x, 0.69, z).scale.set(0.78, 0.41, 0.14);
        sculpt(scene, box, 0xe6cb96, x, 0.69, z + 0.076).scale.set(0.67, 0.29, 0.03);
        sculpt(scene, box, 0x996846, x - 0.05, 0.71, z + 0.097).scale.set(0.4, 0.035, 0.02);
      }
      if (!open(x, z)) continue;
      const match = groves.get(c.key);
      if (
        match &&
        x + 1 < width &&
        z + 1 < height &&
        c.collision &&
        !c.layer &&
        !c.behavior &&
        [i + 1, i + width, i + width + 1].every((j, b) => {
          const t = cells[j];
          return (
            match[b] === t.key &&
            t.collision &&
            !t.layer &&
            !t.behavior &&
            t.elevation === c.elevation &&
            !reserved.has(j)
          );
        })
      ) {
        orchard(scene, x + 0.5, z + 0.5, blocked(x - 1, z) && blocked(x, z - 1), c.key === "Fallarbor/621");
      }
      if (k === "stone") {
        let end = x + 1;
        while (
          end < width &&
          end - x < 5 &&
          open(end, z) &&
          kind[index(end, z)] === k &&
          cells[index(end, z)].elevation === c.elevation
        )
          end++;
        const h = 0.29 + 0.14 * noise(x, z);
        sculpt(scene, box, 0x887971, (x + end - 1) / 2, h / 2, z).scale.set(end - x, h, 1);
        x = end - 1;
      } else if (k === "tuft" || k === "grass") {
        const n = noise(x, z);
        for (const side of [-1, 1]) {
          const m = sculpt(
            scene,
            crown,
            k === "tuft" ? 0xb9bba7 : 0x89a85a,
            x + side * 0.22,
            0.04,
            z + side * (n - 0.5) * 0.45,
          );
          m.scale.set(0.18, 0.15 + 0.12 * n, 0.12);
          m.rotation.z = -0.38;
        }
      } else if (k === "trail") {
        for (const [dx, dz] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          function edge(a, b) {
            const u = index(a, b),
              v = index(a + dx, b + dz);
            return (
              open(a, b) &&
              open(a + dx, b + dz) &&
              kind[u] === "trail" &&
              (kind[v] === "tuft" || kind[v] === "dust") &&
              cells[u].elevation === c.elevation &&
              cells[v].elevation === c.elevation
            );
          }
          if (!edge(x, z) || edge(x - dz, z + dx)) continue;
          let count = 1;
          while (edge(x + dz * count, z - dx * count)) count++;
          drift(scene, x, z, dx, dz, count);
        }
      }
    }
}
