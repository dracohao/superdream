import { BoxGeometry, BufferGeometry, Float32BufferAttribute, DodecahedronGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const key = (n) => "RusturfTunnel/" + n;
const path = (c) =>
  c?.layer === 0 &&
  !c.collision &&
  c.elevation === 3 &&
  c.behavior === 8 &&
  [513, 514, 543].some((n) => c.key === key(n));
const cut = (c) =>
  c?.key === key(537) && c.layer === 1 && c.collision === 1 && c.elevation === 0 && c.behavior === 0;

export function paint({ width, height, cells, border, actors, exits }, scene) {
  scene.userData.indoor = true;
  const inside = (x, z) => x >= 0 && x < width && z >= 0 && z < height;
  const at = (x, z) => (inside(x, z) ? cells[z * width + x] : border[2 * (z & 1) + (x & 1)]);
  const reserved = new Set([...actors, ...exits].map((p) => p.z * width + p.x));
  const box = (x, y, z, w, h, d, color) => sculpt(scene, new BoxGeometry(w, h, d), color, x, y, z);
  const recess = new Set();

  // A pair of smashable rocks across a level passage marks a working face.
  // Keep the brace entirely behind the lip, even after the live props disappear.
  for (const { x, z, graphics } of actors) {
    if (graphics !== 86 || !actors.some((p) => p.graphics === 86 && p.x === x && p.z === z + 1)) continue;
    if (![z, z + 1].every((row) => [-1, 0, 1].every((dx) => path(at(x + dx, row))))) continue;
    if (reserved.has((z - 1) * width + x) || ![-1, 0, 1].every((dx) => cut(at(x + dx, z - 1)))) continue;
    recess.add((z - 1) * width + x);
    box(x, 0.55, z - 1.18, 1, 1.1, 0.64, 0x443638);
    box(x, 0.09, z - 0.68, 1, 0.18, 0.36, 0x70534a);
    for (const dx of [-0.39, 0.39]) {
      box(x + dx, 0.59, z - 0.65, 0.14, 0.94, 0.16, 0x97623e);
      box(x + dx, 0.91, z - 0.65, 0.16, 0.09, 0.18, 0x514849);
    }
    box(x, 1.1, z - 0.69, 1, 0.14, 0.32, 0xbb8651);
    box(x, 0.57, z - 0.78, 0.24, 0.09, 0.13, 0x312e34);
    box(x, 0.73, z - 0.78, 0.14, 0.23, 0.12, 0xffc86a);
    box(x, 0.86, z - 0.78, 0.21, 0.05, 0.14, 0x534447);
  }

  // South-facing mouths have a three-part apron just beyond the warp.
  for (const { x, z } of exits) {
    const mouth = at(x, z);
    if (
      mouth.key !== key(519) ||
      mouth.behavior !== 101 ||
      mouth.collision ||
      !path(at(x, z - 1)) ||
      ![592, 593, 594].every((n, i) => {
        const c = at(x + i - 1, z + 1);
        return c.key === key(n) && c.layer === 0 && c.collision && !c.elevation;
      })
    )
      continue;
    recess.add((z + 1) * width + x);
    for (const side of [-1, 1]) {
      box(x + side * 0.65, 0.25, z + 0.72, 0.27, 0.5, 0.4, 0x806051);
      box(x + side * 0.65, 0.54, z + 0.72, 0.29, 0.08, 0.42, 0xd6a16a);
    }
  }

  function quad(points, color, material = 0) {
    const face = new BufferGeometry();
    face.setAttribute("position", new Float32BufferAttribute(points.flat(), 3));
    face.setIndex([0, 1, 2, 0, 2, 3]);
    sculpt(scene, face, color, 0, 0, 0, material);
  }

  // Broad beds across the dark roof, with lower foreground ridges.
  const tones = (x, z) => {
    const c = at(x, z);
    if (!c.collision || reserved.has(z * width + x) || recess.has(z * width + x))
      return [0, c.key === key(514) ? 0xb28968 : c.behavior === 101 ? 0xe4b982 : 0xc09874];
    if (c.key === key(592) || c.key === key(594)) return [0.29, 0x926e56];
    if (c.key === key(515) || c.key === key(516)) {
      const stone = sculpt(scene, new DodecahedronGeometry(1), 0x916c56, x, 0.18, z);
      stone.rotation.y = x * 2 + z;
      stone.scale.set(0.46, c.key === key(515) ? 0.34 : 0.5, 0.43);
      return [0.15, 0x79574a];
    }
    if ([520, 521, 522, 544, 546].some((n) => c.key === key(n))) return [0.43, 0x584348];
    if (c.behavior >= 50 && c.behavior <= 63) return [0.85, 0x513e40];
    return [1.12, 0x44363d];
  };

  const beds = cells.map((_, i) => tones(i % width, Math.floor(i / width)));
  const level = (x, z) => (inside(x, z) ? beds[z * width + x][0] : at(x, z).key === key(529) ? 1.12 : 0);
  for (let z = 0; z < height; ++z) {
    for (let x = 0; x < width;) {
      const [y, color] = beds[z * width + x];
      let end = x + 1;
      while (end < width && beds[z * width + end][1] === color) ++end;
      quad(
        [
          [x - 0.5, y, z - 0.5],
          [x - 0.5, y, z + 0.5],
          [end - 0.5, y, z + 0.5],
          [end - 0.5, y, z - 0.5],
        ],
        color,
        1,
      );
      x = end;
    }
  }

  // Flush tread marks across narrow breaks in the cut, without raising the actor plane.
  cells.forEach((c, i) => {
    const x = i % width,
      z = Math.floor(i / width);
    if (
      c.key !== key(543) ||
      !path(c) ||
      reserved.has(i) ||
      !path(at(x, z - 1)) ||
      !path(at(x, z + 1)) ||
      !cut(at(x - 1, z)) ||
      !cut(at(x + 1, z))
    )
      return;
    for (const dz of [-0.31, 0, 0.31])
      quad(
        [
          [x - 0.43, 0.004, z + dz],
          [x - 0.43, 0.004, z + dz + 0.08],
          [x + 0.43, 0.004, z + dz + 0.08],
          [x + 0.43, 0.004, z + dz],
        ],
        0x916b53,
        1,
      );
  });

  // Trace exposed edges along their tangent. Split beds at irregular
  // intervals, sharing the same seam height at both ends of each joint.
  for (const [dx, dz] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ]) {
    const tx = dz,
      tz = -dx;
    for (let z = 0; z < height; ++z)
      for (let x = 0; x < width; ++x) {
        const high = level(x, z),
          low = level(x + dx, z + dz);
        if (high <= low) continue;
        const matches = (i) =>
          inside(x + i * tx, z + i * tz) &&
          level(x + i * tx, z + i * tz) === high &&
          level(x + i * tx + dx, z + i * tz + dz) === low;
        if (matches(-1)) continue;
        let length = 1;
        while (matches(length)) ++length;
        const point = (s, f) => {
          // Recess intermediate joints into the rock. Endpoints stay flush at corners.
          const inset = s === 0 || s === length ? 0 : 0.13 * Math.sin(Math.PI * f);
          return [
            x + dx * (0.5 - inset) + tx * (s - 0.5),
            low + (high - low) * f,
            z + dz * (0.5 - inset) + tz * (s - 0.5),
          ];
        };
        const seam = (s) => 0.53 + 0.13 * Math.sin(2 * x + z + 3 * s);
        for (let a = 0, b; a < length; a = b) {
          b = Math.min(length, a + 1.45 + 0.59 * Math.sin(x + 3 * z + a));
          if (length - b < 0.35) b = length;
          const left = [0, seam(a), seam(a) + 0.09, 1],
            right = [0, seam(b), seam(b) + 0.09, 1];
          const colors = [0x735046, 0xb58259, 0x90644e];
          for (let j = 0; j < 3; ++j) {
            quad(
              [point(a, left[j]), point(b, right[j]), point(b, right[j + 1]), point(a, left[j + 1])],
              colors[j],
            );
          }
        }
      }
  }
}
