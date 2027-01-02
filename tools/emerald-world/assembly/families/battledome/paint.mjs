import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  Float32BufferAttribute,
  IcosahedronGeometry,
  PlaneGeometry,
  RingGeometry,
  ShapeUtils,
  Vector2,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const ink = 0x23364d,
  steel = 0x507389,
  frost = 0xbcece2,
  brass = 0xefad67;
const enamel = 0x26717b,
  jade = 0x469b9d,
  copper = 0xba6746;
const between = (n, lo, hi) => n >= lo && n <= hi;

function box(scene, color, x, y, z, w, h, d) {
  return sculpt(scene, new BoxGeometry(w, h, d), color, x, y, z);
}

function strip(scene, color, x, z, width, depth, y = 0) {
  const face = new PlaneGeometry(width, depth, Math.ceil(width / 5)).rotateX(-Math.PI / 2);
  return sculpt(scene, face, color, x, y, z, 1);
}

// Fold a section along a span. Each [depth, height, finish] starts a
// facet, proceeding up the front and over the top. Keep the folds sharp.
function fold(scene, x, z, width, section, a = 0, b = 0) {
  const positions = [],
    colors = [],
    indices = [];
  function vertex(i, right, color) {
    const [depth, height] = section[i];
    positions.push((right ? 0.5 : -0.5) * width, height + (right ? b : a), depth);
    colors.push(color.r, color.g, color.b);
  }
  section.forEach(([, , finish], i) => {
    const next = (i + 1) % section.length,
      k = positions.length / 3;
    const color = new Color(finish);
    vertex(i, false, color);
    vertex(i, true, color);
    vertex(next, true, color);
    vertex(next, false, color);
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  const triangles = ShapeUtils.triangulateShape(
    section.map(([d, h]) => new Vector2(d, h)),
    [],
  );
  for (const right of [false, true]) {
    const k = positions.length / 3,
      color = new Color(ink);
    section.forEach((_, i) => vertex(i, right, color));
    for (const [i, j, l] of triangles) indices.push(k + i, k + (right ? l : j), k + (right ? j : l));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  sculpt(scene, geometry, 0xffffff, x, 0, z);
}

// A standing seam vault. Both the soffit and the back of the gallery
// follow the spring of the arch, including the steep little end bays.
function gallery(scene, left, span, front, quiet) {
  const bays = Math.ceil(span / 3.6);
  const pitch = span / bays;
  const rise = Math.min(1.65, span * 0.12);
  const crown = (i) => 2.35 + rise * Math.sin((Math.PI * i) / bays);
  for (let i = 0; i < bays; i++) {
    const x = left + pitch * (i + 0.5);
    const a = crown(i),
      b = crown(i + 1);
    const back = new BoxGeometry(pitch, 1, 0.39);
    const points = back.attributes.position;
    for (let j = 0; j < points.count; j++)
      points.setY(j, points.getY(j) < 0 ? 0 : (points.getX(j) < 0 ? a : b) - 0.08);
    sculpt(scene, back, ink, x, 0, front - 0.615);
    box(scene, quiet ? steel : 0x527f91, x, 1.34, front - 0.41, pitch - 0.08, 1.54, 0.08);
    if (!quiet) {
      const seats = Math.floor(pitch * 1.65);
      for (let j = 0; j < seats; j++) {
        const seed = i * 17 + j * 11;
        if (seed % 7 === 3) continue;
        const sx = x + pitch * ((j + 0.5) / seats - 0.5);
        const y = 1.27 + 0.17 * Math.sin(seed);
        const shirt = [0x366478, copper, 0x304961, jade, 0x406279, 0xcc9459][seed % 6];
        const head = new IcosahedronGeometry(0.23).rotateZ(Math.PI / 2);
        const hair = new Color(seed % 3 ? ink : 0x663f42);
        const face = new Color(seed % 4 ? 0xd69670 : 0xa36450);
        const colors = [];
        const p = head.attributes.position;
        for (let k = 0; k < p.count; k += 3) {
          const c = p.getY(k) + p.getY(k + 1) + p.getY(k + 2) > 0.23 ? hair : face;
          for (let j = 0; j < 3; j++) colors.push(c.r, c.g, c.b);
        }
        head.setAttribute("color", new Float32BufferAttribute(colors, 3));
        sculpt(scene, head, 0xffffff, sx + 0.04 * Math.cos(seed), y, front - 0.28).rotation.y =
          0.5 * Math.sin(seed);
        sculpt(scene, new IcosahedronGeometry(1), shirt, sx, 0.75, front - 0.29).scale.set(
          0.33,
          y - 0.57,
          0.18,
        );
      }
    }
    fold(scene, x, front, pitch, [
      [0, 0, ink],
      [0, 0.14, enamel],
      [0.065, 0.53, jade],
      [0.065, 0.62, brass],
      [0.045, 0.67, steel],
      [-0.24, 0.7, ink],
      [-0.24, 0, ink],
    ]);
    box(scene, steel, x, 0.81, front, pitch, 0.055, 0.08);
    box(scene, steel, x, 2.09, front - 0.34, pitch, 0.085, 0.12);
    fold(
      scene,
      x,
      front,
      pitch,
      [
        [0.59, -0.14, copper],
        [0.61, -0.055, brass],
        [0.61, 0.015, frost],
        [0.52, 0.09, jade],
        [0.36, 0.13, enamel],
        [-0.54, 0.13, steel],
        [-0.85, 0.05, ink],
        [-0.85, -0.14, ink],
      ],
      a,
      b,
    );
  }
  for (let i = 0; i <= bays; i++) {
    const x = left + pitch * i,
      h = crown(i);
    box(scene, ink, x, h / 2, front, 0.13, h, 0.36);
    fold(
      scene,
      x,
      front,
      0.16,
      [
        [0.65, -0.15, steel],
        [0.65, 0.03, brass],
        [0.46, 0.18, steel],
        [-0.58, 0.18, steel],
        [-0.86, 0.09, ink],
        [-0.86, -0.15, ink],
      ],
      h,
      h,
    );
  }
}

// A single upholstered sweep per bank with tucked piping, a raked back
// and short brass bindings at the ends of the roll.
function bench(scene, x, z, span) {
  fold(scene, x, z, span - 0.04, [
    [0.32, 0, ink],
    [0.32, 0.23, steel],
    [0.39, 0.29, enamel],
    [0.39, 0.38, frost],
    [0.36, 0.415, jade],
    [0.28, 0.44, enamel],
    [-0.21, 0.425, ink],
    [-0.235, 0.48, jade],
    [-0.27, 0.61, steel],
    [-0.31, 0.65, frost],
    [-0.38, 0.65, ink],
    [-0.38, 0, ink],
  ]);
  for (const end of [-1, 1])
    box(scene, brass, x + end * (span / 2 - 0.12), 0.622, z - 0.32, 0.075, 0.07, 0.14);
}

// A brass slip around a recessed enamel field. Keep the two result
// dials and the wider table inserts centred on their interactive tiles.
function inset(scene, x, z, wide) {
  const r = wide ? 0.82 : 0.29;
  const panel = new CircleGeometry(0.84, 8, Math.PI / 8).rotateX(-Math.PI / 2);
  sculpt(scene, panel, ink, x, 0.774, z).scale.set(r, 1, 0.234);
  const rim = new RingGeometry(0.84, 1, 8, 1, Math.PI / 8).rotateX(-Math.PI / 2);
  sculpt(scene, rim, brass, x, 0.774, z).scale.set(r, 1, 0.234);
  const dial = new RingGeometry(0.53, 1, 12).rotateX(-Math.PI / 2);
  sculpt(scene, dial, frost, x, 0.778, z).scale.set(0.135, 1, 0.135);
  if (wide) {
    for (const side of [-1, 1])
      box(scene, side < 0 ? copper : jade, x + side * 0.36, 0.774, z, 0.29, 0.016, 0.14);
  }
}

function counter(scene, start, z, span, at) {
  const x = start + (span - 1) / 2;
  // The results dial shares a run with the adjacent return. The two
  // larger inlays occupy complete three-tile sections only.
  const code = at(start, z);
  const wide = span === 3 && (code === 892 || code === 872);
  const end = start + span - 1;
  const result = code === 923 ? start : at(end, z) === 922 ? end : undefined;
  if (!wide && result === undefined) {
    fold(scene, x, z, span - 0.04, [
      [0.34, 0, ink],
      [0.34, 0.56, steel],
      [0.39, 0.69, 0x95503d],
      [0.39, 0.77, copper],
      [0.31, 0.83, steel],
      [-0.3, 0.83, 0x608698],
      [-0.39, 0.78, ink],
      [-0.39, 0, ink],
    ]);
    return;
  }
  fold(scene, x, z, span - 0.04, [
    [0.32, 0, ink],
    [0.32, 0.16, steel],
    [0.35, 0.53, ink],
    [0.35, 0.635, copper],
    [0.39, 0.69, brass],
    [0.39, 0.76, 0xfaca87],
    [0.33, 0.83, 0x99533c],
    [0.25, 0.77, 0x315264],
    [-0.25, 0.77, 0x825044],
    [-0.31, 0.83, copper],
    [-0.39, 0.8, ink],
    [-0.39, 0, ink],
  ]);
  inset(scene, wide ? x : result, z, wide);
}

function court(scene, left, top, width, depth) {
  const x = left + width / 2,
    z = top + depth / 2;
  strip(scene, 0x558a97, x, z, width, depth, 0.009);
  strip(scene, frost, x, z, 0.07, depth, 0.016);
  for (const [r, color] of [
    [0.94, frost],
    [0.86, brass],
    [0.31, frost],
  ]) {
    const ring = new RingGeometry(r - 0.025, r, 48).rotateX(-Math.PI / 2);
    sculpt(scene, ring, color, x, 0.023, z, 1).scale.set(width / 2, 1, depth / 2);
  }
}

// Merge only matching horizontal treatments. A missing or reserved cell
// ends the run even if the same fixture resumes on its far side.
function runs(width, sample, draw) {
  for (let x = 0; x < width;) {
    const start = x,
      kind = sample(x++);
    while (x < width && sample(x) === kind) x++;
    if (kind) draw(start, x - start, kind);
  }
}

export function paint(reading, scene) {
  const { width, height, cells, actors, exits, border } = reading;
  scene.userData.indoor = true;
  if (!border.every((c) => c.key === "Building/1")) throw Error("Unexpected Dome border");
  const reserved = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const codes = cells.map((c) => {
    if (c.key === "Building/1") return 1;
    const n = c.word & 1023;
    if (c.key !== "BattleDome/" + n) throw Error("Unexpected Dome key " + c.key);
    return n;
  });
  const at = (x, z) => (x >= 0 && x < width ? codes[z * width + x] : undefined);

  // Match the paired header rows. Walkable backdrops stay beyond the floor.
  runs(
    width,
    (x) => {
      const n = at(x, 0),
        below = at(x, 1);
      if (cells[x].elevation || cells[x].behavior || cells[x].layer) return;
      if (
        (between(n, 516, 518) || between(n, 533, 534) || between(n, 549, 550)) &&
        below === n + (n === 533 || n === 534 ? 24 : 8) &&
        cells[x].collision &&
        [0, 1, 2].every((z) => cells[z * width + x]?.collision && !reserved.has(z * width + x))
      )
        return "lobby";
      if (between(n, 577, 583) && below === n + 8) return "hall";
      if (between(n, 720, 721) && below === n) return "stands";
      if ((between(n, 848, 850) || n === 514) && [856, 857, 858, 522, 776].includes(below)) return "room";
    },
    (start, span, kind) => {
      if (span >= 2) gallery(scene, start - 0.5, span, kind === "lobby" ? 2.3 : -1.24, kind === "room");
    },
  );

  for (let z = 0; z < height; z++) {
    runs(
      width,
      (x) => {
        const n = at(x, z),
          c = cells[z * width + x];
        if (n === 1) return c.elevation === 3 ? ink : 0x304458;
        if (n < 608 && n !== 573 && n !== 574) return 0x48697e;
        if (between(n, 720, 730)) return 0x486579;
        if (between(n, 834, 836) || between(n, 844, 845)) return 0x81b7bd;
        if (between(n, 932, 934)) return 0x679eab;
        return 0x94babe;
      },
      (start, span, color) => strip(scene, color, start + (span - 1) / 2, z, span, 1),
    );

    runs(
      width,
      (x) => {
        const i = z * width + x,
          c = cells[i],
          n = codes[i];
        if (c.elevation) return;
        if (c.behavior === 101 && !c.collision && between(n, 573, 574)) return "mat";
        if (c.behavior === 105 && [521, 522, 606].includes(n)) return "threshold";
        if (reserved.has(i) || !c.collision || c.behavior) return;
        if ((n === 513 || n === 598) && cells[i + width]?.behavior === 105) return;
        if (between(n, 513, 572) && !cells[i + width]?.collision) return "wall";
        if (between(n, 597, 607)) return "jamb";
        if (c.layer === 1 && (between(n, 731, 736) || [752, 768, 791, 799, 815, 901, 903].includes(n)))
          return "seat";
        if (between(n, 864, 937)) return "desk";
      },
      (start, span, kind) => {
        const x = start + (span - 1) / 2;
        if (kind === "threshold") {
          strip(scene, steel, x, z, span, 1, 0.012);
          strip(scene, frost, x, z + 0.36, span * 0.68, 0.06, 0.02);
          return;
        }
        if (kind === "mat") {
          strip(scene, ink, x, z, span, 0.86, 0.012);
          strip(scene, brass, x, z + 0.28, span * 0.8, 0.06, 0.02);
          return;
        }
        if (kind === "seat") return bench(scene, x, z, span);
        if (kind === "desk") return counter(scene, start, z, span, at);
        const h = kind === "wall" ? 0.68 : 1.46;
        const d = kind === "wall" ? 0.48 : 0.39;
        fold(scene, x, z, span - 0.04, [
          [d - 0.07, 0, ink],
          [d - 0.07, 0.14, enamel],
          [d, h - 0.18, brass],
          [d, h - 0.115, ink],
          [d, h - 0.03, steel],
          [d - 0.08, h + 0.05, frost],
          [d - 0.16, h + 0.05, steel],
          [-d, h + 0.05, ink],
          [-d, 0, ink],
        ]);
      },
    );

    // The two halves of the arena graphic have different code ranges.
    // Follow their shared interior down to the apron, excluding tapered ends.
    runs(
      width,
      (x) => between(at(x, z), 737, 743) || between(at(x, z), 784, 790),
      (start, span) => {
        if (span < 4 || !between(at(start, z - 1), 724, 730)) return;
        let depth = 1;
        while (
          z + depth < height &&
          depth < 6 &&
          cells
            .slice((z + depth) * width + start, (z + depth) * width + start + span)
            .every(
              (c, j) =>
                !c.collision &&
                !c.elevation &&
                !c.behavior &&
                at(start + j, z + depth) === at(start + j, z) + 8 * depth,
            )
        )
          depth++;
        if (depth >= 3) court(scene, start - 0.5, z - 0.5, span, depth);
      },
    );
  }
}
