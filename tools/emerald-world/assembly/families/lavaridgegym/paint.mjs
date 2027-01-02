import { BoxGeometry, CylinderGeometry, RingGeometry, TubeGeometry, CatmullRomCurve3, Vector3 } from "three";
import { sculpt } from "../../brush/brush.mjs";

// The two floors share boards and one-way drops, but have different masonry.
function surface(c) {
  const code = c.word & 1023;
  if (c.key === "Building/" + code && !c.layer && !c.collision) {
    if (code === 1 && !c.behavior && !c.elevation) return "void";
    if ((code === 6 || code === 7) && c.behavior === 101 && c.elevation === 3) return "exit";
  }
  if (c.key === "LavaridgeGym/" + code) {
    if (!c.layer && !c.collision) {
      if (c.elevation === 3 && !c.behavior && [513, 514, 520, 521, 522, 528].includes(code)) return "deck";
      if (!c.elevation && c.behavior === 104 && [530, 531, 541, 551].includes(code)) return "well";
      if (!c.elevation && c.behavior === 41 && code >= 568 && code <= 572) return "vent";
    }
    if (!c.layer && c.collision && c.behavior === 59 && !c.elevation && (code === 549 || code === 550))
      return "drop";
    if (c.layer === 1 && !c.behavior && !c.elevation) {
      if (!c.collision && [537, 538, 539, 545, 546, 547].includes(code)) return "mat";
      if (c.collision) {
        if ([536, 540, 544, 548].includes(code)) return "post";
        if ([516, 518, 532, 534].includes(code)) return "cedarTop";
        if ([526, 542].includes(code)) return "cedarFace";
        if (code === 523) return "cap";
        if ([524, 533, 543].includes(code)) return "cedarSide";
        if ([553, 555].includes(code)) return "stoneTop";
        if (code === 563) return "stoneFace";
        if ([552, 560, 561].includes(code)) return "stoneSide";
      }
    }
  }
  throw Error("Unsupported LavaridgeGym surface " + c.key);
}

function box(scene, x, z, w, d, bottom, top, color) {
  return sculpt(
    scene,
    new BoxGeometry(w, top - bottom, d, Math.ceil(w / 3), 1, Math.ceil(d / 3)),
    color,
    x,
    (bottom + top) / 2,
    z,
  );
}

function basin(scene, x, z, kind, occupied) {
  const ring = (inner, outer, y, color) =>
    sculpt(scene, new RingGeometry(inner, outer, 20).rotateX(-Math.PI / 2), color, x, y, z);
  // An arrival can be a plain board. Leave its grain visible through the inlay.
  ring(0.365, 0.445, 0.008, 0x643e34).name = "landing";
  ring(0.386, 0.411, 0.012, 0xe8b56c);
  if (kind === "deck") return;
  const hot = kind === "vent";
  sculpt(scene, new CylinderGeometry(0.37, 0.38, 0.025, 20), hot ? 0x467975 : 0x362732, x, 0.005, z);
  ring(0.29, 0.365, 0.022, hot ? 0x9bcac0 : 0xa05a3e);
  ring(0.26, 0.283, 0.026, hot ? 0xffecbb : 0x603d38);
  if (!hot || occupied) return;

  // Thin opposing wisps along the back rim keep the arrival center open.
  for (const side of [-1, 1]) {
    const height = side < 0 ? 0.26 : 0.39;
    const path = new CatmullRomCurve3(
      [
        [0, 0],
        [-0.045, 0.3],
        [0.025, 0.72],
        [0, 1],
      ].map(([u, v]) => new Vector3(side * (0.18 + u), v * height, -0.23 - 0.08 * v)),
    );
    sculpt(scene, new TubeGeometry(path, 8, 0.022, 5), 0xe4ede2, x, 0.026, z).name = "steam";
  }
}

export function paint(reading, scene) {
  const { width, height, cells, border, actors, exits } = reading;
  scene.userData.indoor = true;
  const grid = cells.map(surface);
  const edge = border.map(surface);
  const at = (x, z) =>
    x < 0 || z < 0 || x >= width || z >= height ? edge[(z & 1) * 2 + (x & 1)] : grid[z * width + x];
  const locations = (events) => new Set(events.map(({ x, z }) => z * width + x));
  const people = locations(actors),
    pads = locations(exits);
  const plank = (k) => ["deck", "well", "vent"].includes(k);
  const run = (x, z) => {
    const k = at(x, z);
    if (plank(k)) return "deck";
    if (k === "cap" && !people.has(z * width + x)) return k;
    if (people.has(z * width + x) || pads.has(z * width + x)) return k === "exit" ? k : "deck";
    return k;
  };

  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const k = run(x, z),
        i = z * width + x;
      if (pads.has(i) && (plank(at(x, z)) || at(x, z) === "cap")) basin(scene, x, z, at(x, z), people.has(i));

      const vertical = k.endsWith("Side") || k === "post";
      const dx = vertical ? 0 : 1,
        dz = vertical ? 1 : 0;
      if ((vertical ? z : x) && run(x - dx, z - dz) === k) continue;
      let n = 1;
      while (x + n * dx < width && z + n * dz < height && run(x + n * dx, z + n * dz) === k) n++;
      const w = 1 + (n - 1) * dx,
        d = 1 + (n - 1) * dz;
      const cx = x + (w - 1) / 2,
        cz = z + (d - 1) / 2;
      const slab = (bottom, top, color) => box(scene, cx, cz, w, d, bottom, top, color);

      if (k === "void") continue;
      if (k === "cap") {
        // A blocked wall foot can still be a warp destination.
        slab(-0.24, 0, 0x804431);
        box(scene, cx, z - 0.47, w, 0.06, 0, 0.16, 0xd28248);
      } else if (k === "deck") {
        slab(-0.24, -0.035, 0x614334);
        const wood = [0xcf9264, 0xd89f70, 0xd39869, 0xe0aa78, 0xdba175];
        for (let j = 0; j < 3; j++) {
          const tone = wood[(x + z * 3 + j * j + j * z) % wood.length];
          box(scene, cx, z + (j - 1) / 3, w, 0.322, -0.036, 0, tone);
        }
        if (at(x - 1, z) === "void" || at(x - 1, z).endsWith("Side"))
          box(scene, x - 0.44, z, 0.12, 1, 0, 0.006, 0x905438);
      } else if (k === "exit" || k === "mat") {
        slab(-0.24, 0, k === "exit" ? 0x547575 : 0xad4331);
        for (const s of [-1, 1]) box(scene, cx + s * (w / 2 - 0.12), z, 0.055, 1, 0, 0.009, 0xffce79);
        if (at(x, z + 1) !== k) box(scene, cx, z + 0.39, w - 0.3, 0.06, 0, 0.01, 0xffce79);
      } else if (k === "drop") {
        slab(-0.25, -0.06, 0x523837);
        box(scene, cx, z - 0.14, w, 0.72, -0.06, 0.035, 0xb26b46);
        box(scene, cx, z + 0.18, w, 0.08, 0.035, 0.052, 0xf1bc73);
        for (const s of [-1, 1])
          box(scene, cx + s * 0.11, z + 0.35, 0.28, 0.055, -0.06, -0.043, 0xffdc94).rotation.y = s * 0.52;
      } else if (k === "post") {
        slab(-0.24, 0.18, 0x64362d);
        box(scene, cx, cz, 0.65, d, 0.18, 0.48, 0xaf482e);
        box(scene, cx, cz, 0.72, d, 0.48, 0.56, 0xedaf55);
      } else {
        const stone = k.startsWith("stone");
        const h = k.endsWith("Top") ? 1.28 : vertical ? 0.67 : 0.84;
        slab(-0.25, h, stone ? 0x514953 : 0x804431);
        slab(h, h + 0.065, stone ? 0x93868a : 0xd28248);
        if (vertical) {
          box(scene, cx, cz, 0.68, d, h + 0.065, h + 0.095, stone ? 0x726972 : 0x9f5235);
        } else if (k.endsWith("Face")) {
          box(scene, cx, z + 0.39, w, 0.16, h + 0.065, h + 0.104, stone ? 0xc59d76 : 0xf0b559);
          if (at(x, z - 1) === k.replace("Face", "Top")) {
            for (const s of [-1, 1])
              box(scene, cx + s * (w / 2 - 0.14), z, 0.12, 1, h + 0.065, h + 0.1, 0x533439);
          }
        }
      }
    }
}
