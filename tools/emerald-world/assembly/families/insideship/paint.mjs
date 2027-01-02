import { patches, surfaces, chase, ribs, wrack, doorway, wreckage, lifebuoy } from "./surfaces.mjs";
import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, PlaneGeometry } from "three";
import { sculpt } from "../../brush/brush.mjs";

const cube = new BoxGeometry();
const sheet = new PlaneGeometry().rotateX(-Math.PI / 2);
const facing = new PlaneGeometry();
const iron = 0x364856,
  brass = 0xe4ae66,
  recess = 0x192e39;

// Turned metal and padded edges share a closed profile. Each course runs
// counterclockwise as seen from the finished face. The back is bedded in wood.
function courses(rings, tufted = false) {
  const p = [],
    colors = [],
    indices = [],
    tint = new Color();
  const n = rings[0].length;
  for (const ring of rings) {
    const start = p.length / 3;
    for (const [x, y, z, color] of ring) {
      const i = p.length / 3,
        j = start + ((i - start + 1) % n);
      p.push(x, y, z);
      tint.setHex(color).toArray(colors, i * 3);
      if (start) indices.push(i - n, j - n, i, i, j - n, j);
    }
  }
  const end = p.length / 3 - n;
  if (tufted) {
    // Sink three gathers into the seat between the bolster and foot band.
    const [a, h, b, cloth] = rings.at(-1)[2];
    const stitch = (x, y, z, color) => {
      const i = p.length / 3;
      p.push(x, y, z);
      tint.setHex(color).toArray(colors, i * 3);
      return i;
    };
    let left = end + 7,
      back = end + 6;
    for (let i = 0; i < 3; i++) {
      const x = (a * (2 * i - 1)) / 3;
      const right = i === 2 ? end + 2 : stitch(x, h, b, cloth);
      const far = i === 2 ? end + 3 : stitch(x, h, -b, cloth);
      const tuck = stitch(x - a / 3, h - 0.043, 0, 0x18384a);
      const corners = [left, right, far, back];
      const folds = corners.map((u) =>
        stitch(0.7 * p[3 * tuck] + 0.3 * p[3 * u], h - 0.006, 0.14 * p[3 * u + 2], cloth),
      );
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4,
          u = corners[j],
          v = corners[k];
        indices.push(u, v, folds[j], folds[j], v, folds[k], folds[j], folds[k], tuck);
      }
      left = right;
      back = far;
    }
    indices.push(
      end,
      end + 1,
      end + 2,
      end,
      end + 2,
      end + 7,
      end + 3,
      end + 4,
      end + 5,
      end + 3,
      end + 5,
      end + 6,
    );
  } else {
    for (let i = 1; i < n - 1; i++) indices.push(end, end + i, end + i + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(p, 3));
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function portlight(sea, liner) {
  const rim = sea ? 0x8aced1 : liner ? 0xffce79 : 0xffb75c;
  return courses(
    [
      [0.32, 0, recess],
      [0.316, 0.061, sea ? 0x337674 : 0x784533],
      [0.279, 0.123, rim],
      [0.224, 0.123, rim],
      [0.206, 0.084, 0x122c42],
      [0.194, 0.086, 0xfff7c9],
    ].map(([r, z, color], i) =>
      Array.from({ length: 16 }, (_, j) => {
        const a = (j * Math.PI) / 8;
        return [r * Math.cos(a), r * Math.sin(a), z, i === 5 && j > 8 ? 0x52cfdf : color];
      }),
    ),
  );
}

function cushion(w, d, h, edge, welt, cloth, tufted = false) {
  return courses(
    [
      [0, 0, edge],
      [0.02, h * 0.56, welt],
      [0.085, h, cloth],
    ].map(([inset, y, color]) => {
      const a = w / 2 - inset,
        b = d / 2 - inset,
        r = Math.min(0.11, b * 0.55);
      return [
        [-a + r, b],
        [a - r, b],
        [a, b - r],
        [a, -b + r],
        [a - r, -b],
        [-a + r, -b],
        [-a, -b + r],
        [-a, b - r],
      ].map(([x, z]) => [x, y, z, color]);
    }),
    tufted,
  );
}

// Split the points along the grain of two contrasting veneers.
function compass(light, dark) {
  const p = [],
    colors = [],
    tint = new Color();
  for (let i = 0; i < 8; i++)
    for (const s of [-1, 1]) {
      const a = (i * Math.PI) / 4,
        b = a + (s * Math.PI) / 8,
        r = i % 2 ? 0.64 : 1;
      const tip = [r * Math.cos(a), 0, -r * Math.sin(a)];
      const root = [0.29 * Math.cos(b), 0, -0.29 * Math.sin(b)];
      p.push(0, 0, 0, ...(s > 0 ? tip : root), ...(s > 0 ? root : tip));
      tint.setHex(s > 0 ? light : dark);
      for (let j = 0; j < 3; j++) tint.toArray(colors, colors.length);
    }
  return new BufferGeometry()
    .setAttribute("position", new Float32BufferAttribute(p, 3))
    .setAttribute("color", new Float32BufferAttribute(colors, 3));
}

function classify({ key, behavior, layer, elevation, collision }) {
  if (key.startsWith("General/")) {
    if (elevation === 1 && layer === 1 && !collision) {
      if (behavior === 17 && /^General\/(327|342)$/.test(key)) return "deep";
      if (behavior === 21 && /^General\/(368|376|384|385|393|400|402|410)$/.test(key)) return "wash";
    }
    throw Error("Unknown flood edge " + key);
  }
  if (!key.startsWith("InsideShip/")) throw Error("Unexpected bank " + key);
  const n = Number(key.split("/")[1]);
  if (n === 513) return "void";
  if (!collision && elevation === 3) {
    if (behavior === 18 && [713, 722, 723].includes(n)) return "light";
    if (behavior === 25 && [719, 720, 721, 751, 759, 760, 761, 762].includes(n)) return "shade";
  }
  if (!collision) {
    if (n === 714 || n === 715 || n === 732) return "shade";
    if (n === 525 || n === 541 || n >= 736) return "hold";
    if (n >= 698 && n <= 711) return "carpet";
    return n >= 568 && n <= 674 ? "cabin" : "deck";
  }
  if (behavior === 228) return "debris";
  if (layer && n >= 736 && n <= 757) return "cargo";
  if (layer && [527, 535, 598, 599, 606, 607, 624, 632, 665, 666, 672, 673, 674].includes(n)) return "table";
  if (layer && ((n >= 592 && n <= 605) || [625, 626, 633, 634].includes(n))) return "berth";
  if (n >= 716 && n <= 733) return "hull";
  if (n >= 560 && n <= 562) return "roof";
  return "wall";
}

// Greedy rectangles normally stop at a batch-sized span. Their edges meet at half tiles.
function panels(width, height, sample, draw, limit = 5) {
  const used = new Set();
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const kind = sample(x, z);
      if (!kind || used.has(z * width + x)) continue;
      const matches = (i, j) => !used.has(j * width + i) && sample(i, j) === kind;
      let w = 1,
        d = 1;
      while (w < limit && x + w < width && matches(x + w, z)) w++;
      rows: while (d < 5 && z + d < height) {
        for (let i = x; i < x + w; i++) if (!matches(i, z + d)) break rows;
        d++;
      }
      for (let j = z; j < z + d; j++) for (let i = x; i < x + w; i++) used.add(j * width + i);
      draw(kind, x + (w - 1) / 2, z + (d - 1) / 2, w, d);
    }
}

const floors = new Set(["void", "deck", "cabin", "hold", "carpet", "deep", "wash", "light", "shade"]);
const wet = (k) => ["deep", "wash", "light", "shade"].includes(k);
const tall = (k) => ["wall", "roof", "hull"].includes(k);

// Sweep a section along a timber. Rows run from the far lip towards the
// viewer, then down the face. Share vertices across the rolled edges.
function sweep(rows, dx = 0, dz = 1) {
  const p = [],
    colors = [],
    indices = [],
    tint = new Color();
  const n = rows[0].length;
  for (const row of rows)
    for (const [x, y, z, color] of row) {
      const i = p.length / 3;
      p.push(dz * x + dx * z, y, dz * z - dx * x);
      tint.setHex(color).toArray(colors, i * 3);
      if (i >= n && i % n) indices.push(i - n - 1, i - 1, i - n, i - n, i - 1, i);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(p, 3));
  g.setAttribute("color", new Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

const crown = (k) => (k === "roof" ? 0.71 : 1.1);

// A low deck light with clipped corners. Oxidised surrounds and a slipped
// glazing bar distinguish the wreck from the polished saloon.
function deckLights(scene, width, height, kind, liner, strip) {
  panels(
    width,
    height,
    (x, z) => kind(x, z) === "roof",
    (k, x, z, w, d) => {
      if (d < 2 || w < 3) return;
      const h = crown("roof"),
        rim = liner ? 0xf4bf66 : 0x79a998;
      const a = (w - 1.1) / 2,
        b = Math.min(0.84, d * 0.34);
      const frame = courses(
        [
          [0, 0, 0x291e2a],
          [0.09, 0.137, liner ? 0x843939 : 0x434249],
          [0.16, 0.182, rim],
          [0.235, 0.177, liner ? 0xb86a33 : 0x486864],
          [0.256, 0.114, 0x132839],
          [0.29, 0.116, 0x20465e],
        ].map(([inset, y, color], i) => {
          const u = a - inset,
            v = b - inset,
            r = 0.29 - inset * 0.56;
          return [
            [-u + r, v],
            [u - r, v],
            [u, v - r],
            [u, -v + r],
            [u - r, -v],
            [-u + r, -v],
            [-u, -v + r],
            [-u, v - r],
          ].map(([s, t]) => [s, y, t, i === 5 && t > 0 ? (liner ? 0x53c3c6 : 0x43868b) : color]);
        }),
      );
      sculpt(scene, frame, 0xffffff, x, h, z);
      // Convex skylight. A twisted glazing bar follows the displaced panes.
      const pane = (s, t, lift, c) => [
        s * (a - 0.3) + (!liner && s > 0 && s < 0.99 ? 0.105 * t : 0),
        0.124 + 0.22 * (1 - t * t) + lift,
        t * (b - 0.29),
        c,
      ];
      const light = [0x122439, 0x235278, 0x42979d, 0x8bdacc, 0x448994, 0x2e647a, 0x16314a];
      const lateral = [-1, -0.83, -0.5, -0.24, 0, 0.32, 0.53, 0.86, 1];
      const span = [-1, -0.83, -0.54, -0.28, 0, 0.5, 1];
      const glazing = (rows) => sculpt(scene, sweep(rows), 0xffffff, x, h, z);
      glazing(
        span.map((t, j) =>
          lateral.map((s) => {
            const c = new Color(light[j]).multiplyScalar(0.72 + 0.25 * Math.cos(s * 8 + t * 3));
            return pane(s, t, 0, c.getHex());
          }),
        ),
      );
      for (const s of w === 3 ? [-1, 0, 1] : [-1, -0.55, -0.12, 0.31, 0.67, 1]) {
        glazing(
          span.map((t) =>
            [
              [-0.059, 0, iron],
              [-0.031, 0.056, rim],
              [0.012, 0.058, liner ? brass : 0xe8c88f],
              [0.029, 0.055, rim],
              [0.059, 0, iron],
            ].map(([v, y, c]) => {
              const p = pane(s, t, y, c);
              p[0] += v;
              return p;
            }),
          ),
        );
      }
      for (const s of [-0.72, -0.66, 0.16, 0.71]) {
        glazing(
          span
            .slice(1, 4)
            .map((t) =>
              [-1, 1].map((i) => pane(s + 0.097 * t + i * (s === -0.72 ? 0.031 : 0.009), t, 0.013, 0xa2e2d6)),
            ),
        );
      }
      if (!liner) {
        for (const dir of [-1, 1]) {
          const u = x + dir * (a - 0.175);
          wrack(strip, u, h + 0.163, z + dir * 0.42, 0.83);
          wrack(strip, u - dir * 0.19, h + 0.133, z + dir * 0.59, 0.58);
        }
        const split = [
          [-0.37, 0],
          [-0.28, 0.18],
          [-0.42, 0.33],
          [-0.39, 0.5],
          [-0.51, 0.78],
        ];
        // Follow the chord of each pane between the shared glazing rows.
        const shift = Math.sin(x * 3 + z) > 0.2 ? 0.54 : 0;
        if (w > 3)
          glazing(split.map(([s, t]) => [-0.007, 0.007].map((r) => pane(s + shift + r, t, 0.009, 0x193344))));
      }
    },
    6,
  );
}

function joinery(scene, reading, kind, liner, passage, damp, strip) {
  const { width, height } = reading;
  // Independent of prop placement and any randomness in the shared brush.
  let seed = 0x73686970;
  for (const c of reading.id) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const mix = (a, b, t) => new Color(a).lerp(new Color(b), t).getHex();
  const shaded = liner ? 0x743442 : passage ? 0x352835 : 0x663f39;
  const heart = liner ? 0xc66736 : passage ? 0x814638 : 0xb97448;
  const sap = liner ? 0xffbd67 : passage ? 0xe09451 : 0xeaab69;
  deckLights(scene, width, height, kind, liner, strip);

  let lastFloat = -Infinity;
  // Run the grain lengthwise down narrow partitions. The valley between
  // boards is shared, with a narrow sunlit arris on just one side.
  panels(
    width,
    height,
    (x, z) => tall(kind(x, z)) && kind(x, z),
    (k, x, z, w, d) => {
      const turn = k !== "roof" && d > w,
        length = turn ? d : w,
        span = turn ? w : d;
      const h = crown(k);
      const timber = (rows) => sculpt(scene, turn ? sweep(rows, -1, 0) : sweep(rows), 0xffffff, x, h, z);
      const count = 3 * span,
        rows = [];
      const row = (v, y, color) =>
        [-1, 0, 1].map((s) => {
          const u = (s * length) / 2;
          const salt = damp(x + (turn ? -v : u), z + (turn ? u : v));
          const hue = mix(color, mix(0x163441, 0x479a93, y * 16), salt);
          return [u, s ? 0 : y, v, s ? mix(hue, 0x2a202c, 0.36) : hue];
        });
      for (let i = 0; i < count; i++) {
        const v = i / 3 - span / 2,
          worn = passage && random() < 0.38;
        const hue = mix(shaded, heart, 0.28 + random() * 0.7);
        const rise = 0.023 + random() * 0.013;
        rows.push(
          row(v, 0, 0x352c32),
          row(v + 0.035, rise, mix(hue, sap, 0.48)),
          row(v + (worn ? 0.21 : 0.3), worn ? 0.004 : rise - 0.009, mix(hue, shaded, 0.24)),
        );
        if (length < 2 || random() < 0.36) continue;
        // The check follows the crown down towards the ends of the board.
        const b = v + 0.1 + 0.08 * random(),
          r = worn ? 0.098 : 0.033;
        const left = length * (0.12 + random() * 0.23),
          right = length * (0.14 + random() * 0.23);
        const salt = damp(x, z);
        const base = mix(hue, 0x387775, salt);
        const ink = worn ? 0x30262a : mix(base, 0x32232b, 0.46);
        const fiber = (u, v, c) => [u, rise * (1 - (2 * Math.abs(u)) / length) + 0.004, v, c];
        timber([
          [fiber(-left, b, base), fiber(0, b - r, ink), fiber(right, b - 0.045, base)],
          [
            fiber(-left + 0.06, b + 0.01, base),
            fiber(0, b + 0.012, ink),
            fiber(right - 0.07, b - 0.035, base),
          ],
        ]);
      }
      rows.push(row(span / 2, 0, 0x352c32));
      timber(rows);

      // Cross straps tie the long runs together. Keep the shoulders
      // under the perimeter moulding and pick out the pegs in brass.
      if (length < 3 || k === "roof" || span < 2) return;
      const a = (random() - 0.5) * length * 0.38,
        b = span / 2 - 0.12;
      if (
        !liner &&
        !turn &&
        length >= 4 &&
        damp(x, z) < 0.5 &&
        Math.abs(x - lastFloat) > 7 &&
        random() < 0.58
      ) {
        const u = x + (a < 0 ? 1 : -1) * (length / 2 - 0.86);
        lastFloat = x;
        lifebuoy(strip, u, h + 0.044, z, 0.15 + random());
        wrack(strip, u - 0.27, h + 0.04, z + 0.21, 0.61);
      }
      const patina = damp(x, z),
        copper = mix(liner ? brass : 0xb37846, 0x629e90, patina);
      const rib = [
        [-0.21, 0, shaded],
        [-0.14, 0.087, shaded],
        [-0.089, 0.097, copper],
        [0.089, 0.097, copper],
        [0.14, 0.087, shaded],
        [0.21, 0, shaded],
      ];
      timber([-b, b].map((v) => rib.map(([u, y, c]) => [a + u, y, v, c])));
      for (const s of [-1, 1]) {
        const v = s * (b - 0.29);
        timber(
          [-0.048, 0.048].map((t) =>
            [-0.048, 0.048].map((u) => [a + u, 0.106, v + t, t < 0 ? 0xffdd90 : 0x633e32]),
          ),
        );
      }
    },
  );

  // Mitre the exposed perimeter, including the returns in door recesses.
  // Local +z points outwards, local +x runs along the finished edge.
  for (const [dx, dz] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ]) {
    panels(
      width,
      height,
      (x, z) => {
        const k = kind(x, z);
        return tall(k) && kind(x + dx, z + dz) !== k && k;
      },
      (k, x, z, w, d) => {
        const length = dx ? d : w,
          h = crown(k);
        const cx = x + dx * 0.5,
          cz = z + dz * 0.5;
        const timber = (rows) => sculpt(scene, sweep(rows, dx, dz), 0xffffff, cx, h, cz);
        const ends = [-1, 1].map((s) => {
          const u = (s * (length + 1)) / 2,
            a = x + dz * u,
            b = z - dx * u;
          if (kind(a, b) !== k) return 1;
          return kind(a + dx, b + dz) === k ? -1 : 0;
        });
        const line = (inset, y, color, stain = 0, oxide = 0x37767a) =>
          ends.map((cut, i) => {
            const u = (2 * i - 1) * (length / 2 - cut * inset);
            return [u, y, -inset, mix(color, oxide, stain * damp(cx + dz * u, cz - dx * u))];
          });
        const shell = liner ? 0x24425a : passage ? 0x367279 : 0x3b6472;
        timber([
          line(0.27, 0, shaded, 0.36),
          line(0.216, 0.111, heart, 0.9),
          line(0.074, 0.116, sap, 0.91, 0x80bcac),
          line(0.038, 0.105, liner ? 0xffdb88 : heart, 0.56),
          line(0, 0.056, shaded, 0.52),
          line(0, 0, 0x322731),
        ]);
        timber([
          line(0, 0, 0x192736),
          line(0, -0.18, shell, 0.78),
          line(0, -h * 0.69, shell, 0.68),
          line(0, -h * 0.73, 0x985441, 0.84, 0x92ac6b),
          line(0, -h, 0x172433, 0.5),
        ]);
      },
    );
  }
}

export function paint(reading, scene) {
  scene.userData.indoor = true;
  const { width, height, cells, actors, exits, border } = reading;
  const index = (x, z) => z * width + x;
  const inside = (x, z) => x >= 0 && z >= 0 && x < width && z < height;
  const at = (x, z) => (inside(x, z) ? cells[index(x, z)] : border[(z & 1) * 2 + (x & 1)]);
  const openings = new Set(exits.map(({ x, z }) => index(x, z)));
  const clear = new Set([...openings, ...actors.map(({ x, z }) => index(x, z))]);
  const kinds = cells.map((cell, i) => {
    const k = classify(cell);
    return clear.has(i) && cell.collision ? "deck" : k;
  });
  const kind = (x, z) => (inside(x, z) ? kinds[index(x, z)] : classify(at(x, z)));
  const box = (color, x, y, z, w, h, d) => {
    const m = sculpt(scene, cube, color, x, y, z);
    m.scale.set(w, h, d);
    return m;
  };
  const flat = (color, x, z, w, d, y = 0) => {
    const m = sculpt(scene, sheet, color, x, y, z, 1);
    m.scale.set(w, 1, d);
    return m;
  };

  // The operating liner keeps its varnish. In the wreck the same fittings
  // are salt-bleached, with verdigris below the waterline.
  const liner = reading.id.startsWith("25.");
  const walnut = liner ? 0x663342 : 0x574446,
    teak = liner ? 0xb55b35 : 0x97634a;
  const holly = liner ? 0xffda91 : 0xdab686;

  const { strip, finish } = patches(scene);
  const windows = [];
  const rose = compass(holly, walnut);
  const ports = [portlight(false, liner), portlight(true, false)];
  const veneer = (color, x, y, z, w, d) => sculpt(scene, sheet, color, x, y, z).scale.set(w, 1, d);
  const trim = (color, x, y, z, w, h) => sculpt(scene, facing, color, x, y, z).scale.set(w, h, 1);

  const water = reading.cells.flatMap((_, i) =>
    wet(kind(i % width, Math.floor(i / width))) ? [[i % width, Math.floor(i / width)]] : [],
  );
  const damp = (x, z) => {
    let distance = 8;
    for (const [u, v] of water) distance = Math.min(distance, Math.hypot(x - u, z - v));
    return Math.max(0, Math.min(1, (7 - distance) / 3));
  };
  joinery(scene, reading, kind, liner, !liner && kinds.includes("roof"), damp, strip);

  // Small obstructions are individual piles even where two touch.
  panels(
    width,
    height,
    (x, z) => (kind(x, z) === "debris" ? index(x, z) + 1 : kind(x, z)),
    (k, x, z, w, d) => {
      if (typeof k === "number") k = "debris";
      if (floors.has(k)) {
        if (k === "carpet") flat(0xa62f51, x, z, w, d);
        if (k === "void")
          chase(
            strip,
            x,
            z,
            w,
            d,
            d > w,
            liner,
            d > w ? z + (d + 1) / 2 === height : x + (w + 1) / 2 === width,
          );
        return;
      }
      if (tall(k)) return;

      if (k === "debris") {
        wreckage(strip, x, z, damp(x, z) > 0.5);
        return;
      }
      if (k === "cargo") {
        box(0x895039, x, 0.41, z, w - 0.09, 0.82, d - 0.09);
        sculpt(scene, cushion(w - 0.06, d - 0.06, 0.1, 0x432636, 0xffbd66, 0xc77938), 0xffffff, x, 0.82, z);
        const courses = 3 * d;
        strip(
          Array.from({ length: courses + 1 }, (_, i) =>
            [-1, 0, 1].map((s) => [
              x + s * (w / 2 - 0.115),
              0.924,
              z + (i / courses - 0.5) * (d - 0.23),
              i % 2 ? 0xae5929 : 0xe49b48,
            ]),
          ),
        );
        strip(
          [
            [0.82, 0x52313a],
            [0.68, 0xcd7336],
            [0.21, 0x9a4c2a],
            [0.05, 0x482333],
          ].map(([h, c]) => [-1, 0, 1].map((s) => [x + s * (w / 2 - 0.123), h, z + d / 2 - 0.042, c])),
        );
        for (const s of [-1, 1]) {
          box(iron, x + s * w * 0.34, 0.47, z, 0.085, 0.94, d - 0.03);
          veneer(brass, x + s * w * 0.34, 0.944, z + d * 0.32, 0.066, 0.12);
          veneer(0x9c6039, x, 0.929, z + s * d * 0.22, w - 0.08, 0.025);
        }
        return;
      }
      box(walnut, x, 0.22, z, w - 0.09, 0.44, d - 0.09);
      trim(teak, x, 0.245, z + d / 2 - 0.041, w - 0.25, 0.23);
      trim(holly, x, 0.345, z + d / 2 - 0.036, w - 0.28, 0.023);
      if (k === "berth") {
        const cloth = liner ? 0x1e9296 : [0x427887, 0xb14f48, 0x55887a][Math.floor(x + z) % 3];
        sculpt(
          scene,
          cushion(w - 0.06, d - 0.06, 0.11, 0x19394d, 0x8acdc0, cloth, true),
          0xffffff,
          x,
          0.43,
          z,
        );
        sculpt(
          scene,
          cushion(w * 0.76, d * 0.28, 0.126, 0xb99068, holly, 0xfff0cf),
          0xffffff,
          x,
          0.53,
          z - d * 0.27,
        );
        for (const s of [-1, 1]) veneer(teak, x + s * w * 0.28, 0.66, z - d * 0.27, 0.043, d * 0.28 - 0.17);
        // Let the woven cover roll over the end board. The edge stripes
        // follow the folds, and the cloth drops short of the drawer below.
        const navy = liner ? 0x204466 : 0x344d61;
        strip(
          [
            [0.17, 0.549, navy],
            [0.19, 0.59, holly],
            [0.205, 0.59, navy],
            [0.25, 0.565, navy],
            [0.35, 0.56, cloth],
            [0.417, 0.568, cloth],
            [0.478, 0.563, navy],
            [0.491, 0.476, holly],
            [0.493, 0.399, navy],
          ].map(([v, h, c]) =>
            Array.from({ length: 11 }, (_, i) => {
              const a = Math.sin(2.4 * i + x);
              return [x + (i / 10 - 0.5) * (w - 0.27), h + 0.014 * a, z + d * v + 0.005 * a, c];
            }),
          ),
        );
        trim(brass, x, 0.247, z + d / 2 - 0.035, 0.195, 0.054);
      } else {
        box(teak, x, 0.482, z, w - 0.06, 0.084, d - 0.06);
        // Narrow stringing leaves the broad center clear for the compass.
        const band = 0.0375;
        for (const [offset, color] of [
          [0.095, holly],
          [0.095 + band, walnut],
        ]) {
          const span = w - 2 * offset,
            depth = d - 2 * offset;
          for (const s of [-1, 1]) {
            veneer(color, x, 0.532, z + (s * (depth - band)) / 2, span, band);
            veneer(color, x + (s * (span - band)) / 2, 0.532, z, band, depth - 2 * band);
          }
        }
        veneer(liner ? 0xce7942 : 0xb77d52, x, 0.532, z, w - 0.34, d - 0.34);
        const r = Math.min(w, d) * 0.31;
        sculpt(scene, rose, 0xffffff, x, 0.54, z).scale.set(r, 1, r);
      }
    },
  );

  // One continuous rubbing rail per exposed face. Break rust streaks at
  // different lengths below the rail, even on a long uninterrupted wall.
  panels(
    width,
    height,
    (x, z) => {
      const k = kind(x, z),
        next = kind(x, z + 1);
      return tall(k) && !tall(next) && next !== "void" ? k : null;
    },
    (k, x, z, w) => {
      const face = z + 0.5,
        sea = k === "hull" || damp(x, face) > 0.68;
      const metal = sea ? 0x77afa7 : liner ? brass : 0xb77b51;
      trim(recess, x, 0.15, face + 0.02, w, 0.14);
      if (k === "roof") return;
      // Omit the buried backs of the rubbing rail and kick plate.
      const rail = sea ? 0x529595 : teak;
      sculpt(
        scene,
        sweep(
          [
            [0.83, 0, rail],
            [0.819, 0.037, metal],
            [0.787, 0.037, rail],
            [0.733, 0.035, rail],
            [0.727, 0, recess],
          ].map(([y, v, c]) => [-w / 2, w / 2].map((u) => [u, y, v, c])),
        ),
        0xffffff,
        x,
        0,
        face,
      );
      if (liner) {
        trim(walnut, x, 0.46, face + 0.006, w, 0.49);
        trim(teak, x, 0.465, face + 0.01, w - 0.17, 0.35);
        trim(holly, x, 0.31, face + 0.014, w - 0.24, 0.024);
      }
      const opening = w === 1 && openings.has(index(x, z + 1));
      ribs(strip, x, face, w, sea, liner, opening);
      for (const s of [-1, 1]) trim(holly, x + s * (w / 2 - 0.13), 0.78, face + 0.043, 0.055, 0.055);
      if (w >= 2) {
        windows.push([x, face]);
        const port = sculpt(scene, ports[Number(sea)], 0xffffff, x, 0.63, face);
        port.scale.set(1.24, 1.3, 1.35);
        if (kind(Math.floor(x), z + 1) === "berth") {
          port.position.y += 0.116;
          port.scale.y = 1.06;
        }
        if (kind(Math.floor(x), z + 1) === "cargo") {
          // The lashings sit almost flush against the bulkhead.
          port.scale.z = 0.22;
          return;
        }
        const reflection = sculpt(scene, facing, 0xfffce5, x - 0.045, port.position.y + 0.06, face + 0.124);
        reflection.scale.set(0.18, 0.032, 1);
        reflection.rotation.z = 0.44;
        box(metal, x - 0.358, port.position.y, face + 0.104, 0.056, 0.18, 0.084);
        for (const s of [-1, 1]) trim(recess, x + s * 0.31, port.position.y, face + 0.17, 0.031, 0.047);
      }
    },
  );

  surfaces(reading, kind, tall, wet, liner, windows, damp, strip, clear);

  // Follow the runner edges, stopping short of warp plates.
  for (const [dx, dz] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    panels(
      width,
      height,
      (x, z) => {
        const k = kind(x, z);
        if (k !== "carpet") return;
        if (openings.has(index(x, z)) || kind(x + dx, z + dz) === k) return;
        return k;
      },
      (k, x, z, w, d) => {
        const line = (color, inset, breadth, y) => {
          const args = [dx ? breadth : w, dz ? breadth : d];
          const cx = x + dx * (w / 2 - inset),
            cz = z + dz * (d / 2 - inset);
          flat(color, cx, cz, ...args, y);
        };
        line(0x672940, 0.12, 0.22, dx ? 0.004 : 0.006);
        line(brass, 0.19, 0.035, dx ? 0.009 : 0.011);
      },
    );
  }

  // The waterline follows only the dry perimeter, never an internal seam.
  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const cell = at(x, z),
        k = kind(x, z);
      if (wet(k))
        for (const [dx, dz] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const other = kind(x + dx, z + dz);
          if (wet(other) || other === "void" || openings.has(index(x, z))) continue;
          for (const r of [0, 0.085]) {
            strip(
              [0, 1].map((j) =>
                Array.from({ length: 8 }, (_, i) => {
                  const t = i / 7 - 0.5;
                  const b = 0.45 - r + 0.018 * Math.sin(5 * t + x + z) + j * (r ? 0.012 : 0.033);
                  return [x + t * dz + b * dx, 0.013, z - t * dx + b * dz, r ? 0x4da7aa : 0xb6f8da];
                }),
              ),
              1,
            );
          }
          if (x > 0 && tall(other) && dz === -1) wrack(strip, x, 0, z - 0.32, 0.96);
        }
      if (!openings.has(index(x, z))) continue;
      const n = Number(cell.key.split("/")[1]);
      if ([98, 99].includes(cell.behavior) && [522, 533, 678, 692, 693].includes(n)) {
        flat(recess, x, z, 0.88, 0.98, 0.012);
        for (const s of [-1, 1]) box(brass, x + s * 0.37, 0.04, z, 0.065, 0.08, 0.98);
        for (let i = -2; i <= 2; i++)
          box(i < 0 ? 0x859e99 : 0xedd298, x, 0.058 - i * 0.018, z + i * 0.19, 0.69, 0.07, 0.109).name =
            "ladder rung";
        continue;
      }
      if (![538, 555, 563, 564, 612, 613, 663, 667, 668, 694, 695, 708, 714, 715, 732].includes(n)) continue;
      const south = [538, 564, 708, 612, 613, 667, 668, 714, 715].includes(n);
      const paired = [612, 613, 667, 668, 714, 715].includes(n);
      const edge = south ? 1 : -1;
      const tint = wet(k) ? 0x87d2c6 : brass;
      flat(recess, x, z + 0.28 * edge, 1, 0.41, 0.017);
      flat(tint, x, z + 0.09 * edge, 1, 0.047, 0.021);
      if (paired) {
        const s = [612, 667, 714].includes(n) ? -1 : 1;
        flat(tint, x + s * 0.46, z + 0.28, 0.066, 0.4, 0.022);
        for (let i = 0; i < 3; i++) {
          const c = wet(k) ? 0x60c5bd : 0xd49761;
          strip(
            [
              [0, c],
              [0.026, iron],
              [0.081, 0x142439],
            ].map(([v, hue]) =>
              [-0.43, 0.43].map((u) => [x + u - s * 0.037, 0.025, z + 0.164 + i * 0.105 + v, hue]),
            ),
            1,
          );
        }
        continue;
      }
      if (south) {
        // Seen from behind the jamb. Expose the worn threshold on the
        // approach side, even with the deckhouse between it and the camera.
        strip(
          [
            [-0.46, 0x44202d],
            [-0.422, brass],
            [-0.39, 0x933c37],
            [-0.04, 0x552433],
            [0.08, 0x251629],
          ].map(([v, c]) => [-0.43, 0.43].map((u) => [x + u, 0.016, z + v, c])),
          1,
        );
      }
      const backed = tall(kind(x, z + edge));
      if (!backed && !["InsideShip/686", "InsideShip/687"].includes(at(x, z + edge).key)) continue;
      doorway(strip, x, z + 0.385 * edge, n === 563 || n === 564, wet(k), liner, south);
    }
  finish();
}
