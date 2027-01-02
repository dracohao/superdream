import { BoxGeometry, CylinderGeometry, PlaneGeometry, RingGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const cedar = 0x834735,
  ink = 0x423337,
  brass = 0xe6ae54,
  linen = 0xffe3ad;
const mats = new Map([
  [577, 0x538982],
  [673, 0xb25b43],
  [705, 0x496888],
]);

export function paint(reading, scene) {
  scene.userData.indoor = true;
  scene.name = "Petalburg Gym";
  const { width, height, cells, exits, actors } = reading;
  const index = (x, z) => z * width + x;
  const warps = new Set(exits.map((e) => index(e.x, e.z)));
  const reserved = new Set([...actors, ...exits].map((e) => index(e.x, e.z)));
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[index(x, z)] : undefined);
  function gym(x, z, code, layer, collision, elevation = 0) {
    const c = at(x, z);
    return (
      c?.key === "PetalburgGym/" + code &&
      c.behavior === 0 &&
      c.layer === layer &&
      c.collision === collision &&
      c.elevation === elevation
    );
  }
  const box = (x, y, z, w, h, d, color) => sculpt(scene, new BoxGeometry(w, h, d), color, x, y, z);
  const flat = (x, z, w, d, color, y = 0) => {
    const mesh = sculpt(
      scene,
      new PlaneGeometry(w, d, Math.ceil(w / 3), Math.ceil(d / 3)),
      color,
      x,
      y,
      z,
      1,
    );
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  };

  // A run ends at a change of material or an opening, even within one panel.
  function runs(z, classify, draw) {
    for (let x = 0; x < width;) {
      const start = x,
        kind = classify(x++);
      while (x < width && classify(x) === kind) x++;
      if (kind) draw((start + x - 1) / 2, x - start, kind);
    }
  }

  function court(x, z, first, color) {
    const elevation = at(x, z).elevation;
    if (elevation !== 0 && elevation !== 3) return;
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 7; i++)
        if (!gym(x + i, z + j, first + 8 * j + i, 0, 0, elevation) || warps.has(index(x + i, z + j))) return;
    const cx = x + 3,
      cz = z + 1.5;
    flat(cx, cz, 6.84, 3.84, ink, 0.003);
    flat(cx, cz, 6.7, 3.7, color, 0.006).name = "Practice mat";
    const circle = sculpt(scene, new RingGeometry(1.29, 1.34, 48), linen, cx, 0.01, cz, 1);
    circle.rotation.x = -Math.PI / 2;
    for (const side of [-1, 1]) {
      flat(cx + side * 0.78, cz, 0.07, 0.67, linen, 0.011);
      flat(cx + side * 2.96, cz, 0.04, 3.15, linen, 0.011);
      for (const end of [-1, 1]) flat(cx + side * 2.65, cz + end * 1.55, 0.55, 0.05, linen, 0.011);
    }
  }

  function screen(x, z, w) {
    box(x, 0.88, z, w, 1.76, 0.62, 0xe4be86);
    box(x, 0.16, z + 0.02, w, 0.32, 0.69, cedar);
    box(x, 1.59, z, w, 0.1, 0.7, cedar);
    box(x, 1.82, z, w, 0.16, 0.82, ink);
    for (const side of [-1, 1]) box(x + side * (w / 2 - 0.07), 0.9, z + 0.31, 0.14, 1.8, 0.13, cedar);
    if (w >= 2) {
      const bays = Math.ceil(w / 2);
      for (let i = 1; i < bays; i++) box(x - w / 2 + (i * w) / bays, 0.94, z + 0.32, 0.05, 1.22, 0.06, cedar);
    }
  }

  function gate(x, z) {
    // The warp itself may be solid until a script unlocks it. No baked leaf.
    if (
      !warps.has(index(x, z)) ||
      !gym(x, z - 1, 536, 0, 1) ||
      !(gym(x, z + 1, 531, 0, 0, 3) || gym(x, z + 1, 534, 0, 0, 3))
    )
      return;
    for (const s of [-1, 1]) {
      if (!wall(x + s, z)) return;
    }
    for (const s of [-1, 1]) {
      const p = x + s * 0.61;
      box(p, 0.98, z + 0.4, 0.18, 1.96, 0.18, cedar);
      box(p, 1.56, z + 0.4, 0.21, 0.13, 0.2, brass);
    }
    box(x, 2.06, z + 0.22, 1.61, 0.2, 0.52, ink).name = "Branch lintel";
    box(x, 1.94, z + 0.37, 1.42, 0.05, 0.19, brass);
    flat(x, z, 1, 1, 0x563837, 0.004);
    flat(x, z + 0.39, 0.94, 0.1, brass, 0.009);
  }

  function wall(x, z) {
    const c = at(x, z);
    if (
      !c ||
      reserved.has(index(x, z)) ||
      !c.collision ||
      c.behavior ||
      c.elevation ||
      !c.key.startsWith("PetalburgGym/")
    )
      return false;
    const code = c.word & 1023;
    return (
      c.key === "PetalburgGym/" + code &&
      ((c.layer === 1 && code !== 584) || (c.layer === 0 && [688, 696].includes(code)))
    );
  }

  for (let z = 0; z < height; z++) {
    // Recess the blank bands separating disconnected courts.
    runs(
      z,
      (x) => (gym(x, z, 520, 0, 1) ? "gap" : "deck"),
      (x, w, kind) => {
        if (kind === "gap") flat(x, z, w, 1, 0x292531, -0.24);
        else {
          flat(x, z, w, 1, 0x995c40, -0.006);
          for (const s of [-1, 1]) flat(x, z + s * 0.25, w, 0.487, s < 0 ? 0xe2ad70 : 0xdca267, 0);
        }
      },
    );
    runs(
      z,
      (x) => wall(x, z),
      (x, w) => screen(x, z, w),
    );
    runs(
      z,
      (x) => {
        if (!warps.has(index(x, z))) return;
        const c = at(x, z);
        if (gym(x, z, 513, 0, 0, 3) && gym(x, z + 1, 520, 0, 1)) return "Return";
        if (
          ["Building/6", "Building/7"].includes(c.key) &&
          c.behavior === 101 &&
          !c.collision &&
          !c.layer &&
          c.elevation === 3
        )
          return "Entrance";
      },
      (x, w, kind) => {
        flat(x, z, w, 0.94, kind === "Entrance" ? 0xb04835 : 0x526664, 0.007).name = kind;
        for (const s of [-1, 1]) flat(x + s * 0.14, z + 0.12, 0.34, 0.07, linen, 0.012).rotation.z = s * 0.5;
      },
    );
    for (let x = 0; x < width; x++) {
      const c = at(x, z),
        code = c.word & 1023;
      if (mats.has(code)) court(x, z, code, mats.get(code));
      if (gym(x, z, 544, 0, c.collision)) gate(x, z);
      if (reserved.has(index(x, z))) continue;
      if (gym(x, z, 584, 1, 1) && gym(x, z - 1, 576, 0, 0, at(x, z - 1)?.elevation)) {
        box(x, 0.17, z, 0.76, 0.34, 0.76, ink);
        sculpt(scene, new CylinderGeometry(0.22, 0.31, 0.63, 8), cedar, x, 0.65, z);
        sculpt(scene, new CylinderGeometry(0.31, 0.25, 0.17, 8), brass, x, 1.05, z);
      }
      // Twin slatted alcoves frame the final court's central host.
      if (
        gym(x, z, 560, 1, 1) &&
        gym(x + 1, z, 561, 1, 1) &&
        gym(x, z - 1, 552, 1, 1) &&
        gym(x + 1, z - 1, 553, 1, 1) &&
        wall(x, z) &&
        wall(x + 1, z)
      ) {
        box(x + 0.5, 1, z + 0.39, 1.74, 1.23, 0.06, 0x34615c);
        for (let i = -2; i <= 2; i++) box(x + 0.5 + i * 0.31, 1, z + 0.44, 0.06, 1.23, 0.055, brass);
      }
      if (gym(x, z, 542, 1, 1) && gym(x - 1, z, 541, 1, 1) && gym(x + 1, z, 543, 1, 1) && wall(x, z + 1)) {
        box(x, 1.08, z + 1.39, 0.81, 1.43, 0.07, 0x993e2d);
        box(x, 1.2, z + 1.44, 0.37, 0.37, 0.05, brass).rotation.z = Math.PI / 4;
      }
    }
  }
}
