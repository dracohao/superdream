import { BoxGeometry, CylinderGeometry, Group, PlaneGeometry, RingGeometry } from "three";
import { circuit } from "../../switches/circuit.mjs";
import { sculpt } from "../../brush/brush.mjs";

const ink = 0x203344,
  steel = 0x496473,
  ceramic = 0xc4ded9;
const copper = 0xd48244,
  gold = 0xffc441,
  mint = 0x56f6cd;
const box = (g, color, x, y, z, w, h, d) => sculpt(g, new BoxGeometry(w, h, d), color, x, y, z);
const disc = (g, color, y, radius, h, sides = 12) =>
  sculpt(g, new CylinderGeometry(radius, radius, h, sides), color, 0, y, 0);

function fixture(scene, name, x, z, turn = 0) {
  const g = new Group();
  g.name = name;
  g.position.set(x, 0, z);
  g.rotation.y = turn;
  scene.add(g);
  return g;
}

// PropCatalog supplies the moving dynamo-key. Leave its center clear.
function plate(g) {
  sculpt(g, new RingGeometry(0.425, 0.49, 8).rotateX(-Math.PI / 2), ink, 0, 0.004, 0);
  sculpt(g, new RingGeometry(0.43, 0.45, 8).rotateX(-Math.PI / 2), copper, 0, 0.005, 0);
}

function coil(g, height) {
  disc(g, ink, 0.08, 0.41, 0.16, 8);
  disc(g, steel, height / 2, 0.265, height);
  for (let i = 0; i < 3; i++) disc(g, copper, height - 0.16 - i * 0.115, 0.305, 0.062);
  disc(g, ceramic, height, 0.34, 0.105, 8);
  disc(g, ink, height + 0.065, 0.223, 0.04);
  disc(g, gold, height + 0.091, 0.157, 0.028);
}

// Both axes use the same channel. Retracted contacts sit flush in the track.
function track(g) {
  box(g, ink, 0, 0.006, 0, 2, 0.012, 0.38);
  for (const side of [-1, 1]) {
    box(g, steel, 0, 0.017, side * 0.156, 2, 0.012, 0.036);
    box(g, copper, side * 0.81, 0.021, 0, 0.31, 0.022, 0.144);
  }
}

function wall(g, length, height) {
  box(g, ink, 0, height / 2, 0, length, height, 0.98);
  box(g, steel, 0, height * 0.56, 0, length, height * 0.59, 1);
  box(g, ceramic, 0, height, 0, length, 0.09, 0.99);
  box(g, copper, 0, height + 0.052, 0.29, length, 0.02, 0.074);
  box(g, mint, 0, height * 0.24, 0.503, length * 0.72, 0.036, 0.014);
}

// Full bank keys, partitioned by the reader's layer and collision flags.
const parts = new Map();
function register(kind, codes, collision = 0, layer = 0, elevation = 0) {
  for (const code of codes) parts.set("MauvilleGym/" + code, { kind, collision, layer, elevation });
}
register("deck", [514, 515, 516, 521, 522, 523, 524, 566, 567, 591]);
register("switch", [517], 0, 1, 3);
register("rim", [519, 530, 531, 564, 565, 580], 1);
register("side", [525, 527, 572, 573], 1);
register("wall", [526, 533, 535, 541, 543, 548, 551, 556, 559], 1, 1);
register("dais", [549, 550, 557, 558], 0, 1);
register("crest", [586, 587, 594, 595], 1, 1);
register("post", [536, 542, 579, 582, 583, 590], 1, 1);
register("socket", [528, 534]);
register("terminal", [576], 1);
register("live", [552, 553], 1, 1);
register("idle", [570, 571, 538, 593]);
register("live", [584, 592], 1);
register("canopy", [544, 545, 562, 563]);

function classify(c) {
  if (!c.layer && !c.elevation) {
    if (c.key === "Building/1" && !c.behavior && c.collision === 1) return "void";
    if (["Building/6", "Building/7"].includes(c.key) && c.behavior === 101 && !c.collision)
      return "threshold";
  }
  const p = parts.get(c.key);
  if (!p || c.behavior || p.layer !== c.layer || p.collision !== c.collision || p.elevation !== c.elevation)
    throw Error("Unsupported induction hall cell " + c.key);
  return p.kind;
}

export function paint(reading, scene) {
  const { width, height, cells, actors, exits } = reading;
  scene.userData.indoor = true;
  const clear = new Set([...actors, ...exits].map(({ x, z }) => x + width * z));
  const kinds = cells.map(classify);
  const layout = circuit(reading);
  scene.userData.circuit = layout;
  for (const { x, z } of layout.switches) plate(fixture(scene, "switch", x, z));
  // Circuit.draw owns the full elevated span, including its fading state.
  for (const {
    cells: [a, b],
  } of layout.beams) {
    track(fixture(scene, "track", (a.x + b.x) / 2, (a.z + b.z) / 2, a.x === b.x ? Math.PI / 2 : 0));
  }
  const at = (x, z) => (x < 0 || x >= width || z < 0 || z >= height ? -1 : z * width + x);
  const key = (i, code) => cells[i]?.key === "MauvilleGym/" + code;

  // Continuous terrazzo courses. The alcove and exit have their own inlaid surfaces.
  for (let z = 0; z < height; z++) {
    for (let x = 0; x < width;) {
      const i = at(x, z),
        kind = kinds[i];
      let end = x + 1;
      while (end < width && kinds[at(end, z)] === kind) end++;
      const length = end - x,
        center = x + (length - 1) / 2;
      if (kind !== "void") {
        const color = kind === "dais" ? 0x397f89 : kind === "threshold" ? copper : 0x90acb2;
        sculpt(scene, new PlaneGeometry(length, 1, length).rotateX(-Math.PI / 2), color, center, 0, z, 1);
      }
      if (kind === "wall" || kind === "rim" || kind === "crest") {
        for (let a = x; a < end;) {
          if (clear.has(at(a, z))) {
            a++;
            continue;
          }
          let b = a + 1;
          while (b < end && !clear.has(at(b, z))) b++;
          const g = fixture(scene, kind, (a + b - 1) / 2, z);
          wall(g, b - a, kind === "rim" ? 0.55 : kind === "crest" ? 1.54 : 1.08);
          if (kind === "crest" && key(at(a, z), 594) && b - a === 2) {
            const dial = fixture(g, "inductor", 0, 0.51);
            dial.position.y = 0.94;
            dial.rotation.x = Math.PI / 2;
            disc(dial, copper, 0, 0.49, 0.1);
            disc(dial, ink, 0.058, 0.4, 0.06);
            disc(dial, mint, 0.105, 0.25, 0.044);
          }
          a = b;
        }
      }
      if (kind === "threshold" || kind === "dais") {
        for (const s of [-1, 1]) box(scene, gold, center + s * (length / 2 - 0.09), 0.006, z, 0.05, 0.012, 1);
      }
      x = end;
    }
  }

  for (let i = 0; i < cells.length; i++) {
    if (clear.has(i)) continue;
    const x = i % width,
      z = Math.floor(i / width),
      kind = kinds[i];
    const above = at(x, z - 1);
    if (kind === "side" && (kinds[above] !== kind || clear.has(above))) {
      let end = z + 1;
      while (kinds[at(x, end)] === kind && !clear.has(at(x, end))) end++;
      const turn = key(i, 525) || key(i, 572) ? Math.PI / 2 : -Math.PI / 2;
      wall(fixture(scene, kind, x, (z + end - 1) / 2, turn), end - z, 0.55);
    }
    if (kind === "post" || kind === "terminal")
      coil(fixture(scene, "coil", x, z), kinds[above] === "socket" ? 1.16 : 0.85);
  }
}
