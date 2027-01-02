import { BoxGeometry, CylinderGeometry, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const cedar = [0xc08c62, 0xba855e, 0xc79268, 0xc38e63, 0xba8862];
const brass = 0xe6ae60;
const gym = (code) => "DewfordGym/" + code;

// Maximal half-open spans, also used down the sides of the passages.
function runs(length, sample, draw) {
  for (let a = 0, b; a < length; a = b) {
    const kind = sample(a);
    b = a + 1;
    while (b < length && sample(b) === kind) b++;
    if (kind) draw(a, b, kind);
  }
}

export function paint({ width, height, cells, actors, exits }, scene) {
  scene.userData.indoor = true;
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const at = (x, z) => (inside(x, z) ? cells[z * width + x] : undefined);
  const solid = (x, z) => !!at(x, z)?.collision && !reserved.has(z * width + x);
  const open = (x, z) => inside(x, z) && !solid(x, z);
  const box = (x, y, z, w, h, d, color) =>
    sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 3), 1, Math.ceil(d / 3)), color, x, y, z);
  const face = (x, z, w, d, color, y = 0) =>
    sculpt(
      scene,
      new PlaneGeometry(w, d, Math.ceil(w / 3), Math.ceil(d / 3)).rotateX(-Math.PI / 2),
      color,
      x,
      y,
      z,
      1,
    );

  // Contact stays at zero across the passage elevation transitions. Expose a
  // little dark caulking between courses, with butt joints on staggered centers.
  face((width - 1) / 2, (height - 1) / 2, width, height, 0x503d37, -0.018);
  for (let z = 0; z < height; z++) {
    runs(
      width,
      (x) => (solid(x, z) ? "wall" : "deck"),
      (a, b, kind) => {
        const mid = (a + b - 1) / 2;
        if (kind === "wall") {
          box(mid, 0.15, z, b - a, 0.34, 1, 0x203a43);
          box(mid, 0.35, z, b - a, 0.06, 1, 0x356066);
          return;
        }
        for (let course = 0; course < 3; course++) {
          const n = z * 3 + course;
          for (let start = a; start < b;) {
            const end = Math.min(b, start + (start === a ? 1.5 + ((n * 7) % 6) * 0.5 : 4.5));
            face(
              (start + end - 1) / 2,
              z + (course - 1) / 3,
              end - start - 0.012,
              0.32,
              cedar[(n * 3 + Math.floor(start)) % cedar.length],
            );
            start = end;
          }
        }
      },
    );
  }

  // Pale coping only on exposed banks. Keep the foreground below waist height.
  for (const horizontal of [true, false]) {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < (horizontal ? height : width); i++) {
        runs(
          horizontal ? width : height,
          (j) => (horizontal ? solid(j, i) && open(j, i + sign) : solid(i, j) && open(i + sign, j)),
          (a, b) => {
            const mid = (a + b - 1) / 2,
              edge = i + sign * 0.435;
            const length = b - a - 0.18;
            box(
              horizontal ? mid : edge,
              0.4,
              horizontal ? edge : mid,
              horizontal ? length : 0.08,
              0.04,
              horizontal ? 0.08 : length,
              0x86b6ab,
            );
          },
        );
      }
    }
  }

  function well(x, z) {
    const ring = (r, y, h, color) => sculpt(scene, new CylinderGeometry(r, r, h, 12), color, x, y, z);
    ring(0.36, 0.415, 0.07, 0x182e38);
    ring(0.3, 0.47, 0.04, brass);
    ring(0.25, 0.5, 0.02, 0x39505a);
    ring(0.205, 0.514, 0.008, 0xffedac).name = "lens";
    for (const dx of [-0.08, 0.08]) box(x + dx, 0.53, z, 0.024, 0.024, 0.41, 0x92633f);
  }

  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const c = at(x, z),
        north = at(x, z - 1),
        east = at(x + 1, z);
      if (
        solid(x, z) &&
        c.layer === 1 &&
        !c.elevation &&
        !north?.layer &&
        ((c.key === gym(551) && north?.key === gym(543) && north.elevation === 1 && !north.collision) ||
          (c.key === gym(566) && north?.key === gym(558) && !north.elevation && solid(x, z - 1)))
      ) {
        well(x, z);
      }

      // The paired backboard sits behind the ring. Reserve height for this
      // one crest, facing south above the otherwise low partition caps.
      if (
        c.key === gym(579) &&
        east?.key === gym(580) &&
        north?.key === gym(571) &&
        at(x + 1, z - 1)?.key === gym(572) &&
        [x, x + 1].every((u) =>
          [z, z - 1].every((v) => solid(u, v) && at(u, v).layer === 1 && at(u, v).elevation === c.elevation),
        )
      ) {
        box(x + 0.5, 0.94, z - 0.18, 1.86, 1.12, 0.22, 0x214653);
        box(x + 0.5, 1.53, z - 0.18, 1.98, 0.08, 0.34, 0xb96a44);
        for (const dx of [-0.36, 1.36]) box(x + dx, 0.94, z - 0.05, 0.06, 1.1, 0.06, brass);
        sculpt(
          scene,
          new CylinderGeometry(0.37, 0.37, 0.06, 24).rotateX(Math.PI / 2),
          brass,
          x + 0.5,
          1,
          z - 0.05,
        );
        for (const dy of [-0.12, 0, 0.12])
          box(x + 0.5, 1 + dy, z, 0.46 - Math.abs(dy), 0.06, 0.05, 0x214653).rotation.z = 0.32;
      }

      // A single woven square under the sparring pair, with a double tide line.
      if (
        c.key === gym(555) &&
        east?.key === gym(556) &&
        at(x, z + 1)?.key === gym(563) &&
        at(x + 1, z + 1)?.key === gym(564) &&
        [c, east, at(x, z + 1), at(x + 1, z + 1)].every(
          (t) => !t.collision && t.layer === 1 && t.elevation === c.elevation,
        )
      ) {
        face(x + 0.5, z + 0.5, 2, 2, 0x24515b, 0.004);
        face(x + 0.5, z + 0.5, 1.82, 1.82, 0xe6cc93, 0.008);
        for (const offset of [0.68, 0.77]) face(x + 0.5, z + 0.5 + offset, 1.82, 0.035, 0xb95b3e, 0.012);
      }

      // Paired primary-bank exit. Carry the deck through at floor level.
      if (
        c.key === "Building/6" &&
        east?.key === "Building/7" &&
        [c, east].every((t) => !t.collision && t.behavior === 101) &&
        [x, x + 1].every((u) => exits.some((e) => e.x === u && e.z === z))
      ) {
        face(x + 0.5, z, 2, 1, 0xa24e39, 0.004);
        for (const dx of [-0.35, 1.35]) face(x + dx, z, 0.055, 1, brass, 0.008);
      }
    }
}
