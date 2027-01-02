import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { sculpt } from "../../brush/brush.mjs";

const { sin, cos, floor, max, min, abs, exp, hypot, PI } = Math;
const sat = (a) => max(0, min(1, a));
const hash = (x, z) => {
  const f = sin(71.13 * x + 177.79 * z + 3.7) * 43758.5453;
  return f - floor(f);
};
const mix = (a, b, t) => new Color(a).lerp(new Color(b), sat(t)).getHex();

// Indexed strips in deck coordinates. Use the same five-tile cells as the
// field writer, which also clips batches that straddle a cell boundary.
export function patches(scene) {
  const cells = new Map(),
    tint = new Color();
  function strip(rows, material = 0) {
    const [x, , z] = rows[0][0];
    const key = [floor((x + 0.5) / 5), floor((z + 0.5) / 5), material].join();
    if (!cells.has(key)) cells.set(key, { p: [], rgb: [], idx: [], material });
    const { p, rgb, idx } = cells.get(key),
      n = rows[0].length;
    for (let r = 0; r < rows.length; r++)
      for (let j = 0; j < n; j++) {
        const [u, h, v, c] = rows[r][j],
          i = p.length / 3;
        p.push(u, h, v);
        tint.setHex(c).toArray(rgb, 3 * i);
        if (r && j) idx.push(i - n - 1, i - 1, i - n, i - n, i - 1, i);
      }
  }
  function finish() {
    for (const { p, rgb, idx, material } of cells.values()) {
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(p, 3));
      g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
      g.setIndex(idx);
      sculpt(scene, g, 0xffffff, 0, 0, 0, material);
    }
  }
  return { strip, finish };
}

export function surfaces({ width, height, cells }, kind, tall, wet, liner, ports, damp, strip, clear) {
  const blocked = (k) => tall(k) || ["berth", "cargo", "table", "void", "debris"].includes(k);
  const inside = (x, z) => x >= 0 && x < width && z >= 0 && z < height;
  const wood = (x, z) =>
    inside(x, z) && !tall(kind(x, z)) && !wet(kind(x, z)) && !["void", "carpet"].includes(kind(x, z));

  // Evaluate the pool cast by each scuttle in deck space, so a shaft
  // carries across butt joints. Fade towards the cold foot of the hull.
  function light(x, z) {
    let l = 0.43 + 0.12 * sin(x * 1.37 + z * 0.83) + 0.07 * cos(z * 2.8 - x * 0.56);
    for (const [u, v] of ports) {
      const t = z - v;
      if (t < 0 || t > 5) continue;
      const r = (x - u - 0.39 * t) / (0.39 + 0.2 * t);
      l += exp(-r * r - (t - 1.54) ** 2 * 0.46) * 0.92;
    }
    let shade = 0;
    for (let i = Math.round(x) - 1; i <= Math.round(x) + 1; i++)
      for (let j = Math.round(z) - 1; j <= Math.round(z) + 1; j++) {
        if (inside(i, j) && !blocked(kind(i, j))) continue;
        const distance = hypot(max(0, abs(x - i) - 0.5), max(0, abs(z - j) - 0.5));
        shade = max(shade, exp(-distance * 4));
      }
    return sat(l + 0.16 - 0.51 * shade);
  }

  for (let z = 0; z < height; z++)
    for (let x = 0; x < width;) {
      if (!wood(x, z)) {
        x++;
        continue;
      }
      let end = x + 1;
      while (wood(end, z)) end++;
      for (let j = 0; j < 3; j++) {
        const v = z - 0.5 + j / 3;
        for (let left = x - 0.5; left < end - 0.5;) {
          const span = left === x - 0.5 ? 0.85 + 2.6 * hash(x, v) : 2.7 + hash(left, v) * 1.86;
          const right = end - 0.5 - left - span < 0.65 ? end - 0.5 : left + span;
          const n = max(3, Math.ceil((right - left) * 1.9)),
            a = hash(v, left);
          const cols = Array.from({ length: n + 1 }, (_, i) => {
            const u = left + ((right - left) * i) / n;
            const k = kind(min(end - 1, Math.round(u)), z);
            const base = k === "hold" ? 0x86533b : liner ? 0xbc693c : k === "deck" ? 0xab6750 : 0xba7350;
            const l = light(u, v + 0.16),
              salt = damp(u, v + 0.16);
            const c = mix(mix(0x33273a, base, 0.12 + l * 0.96), 0xffda90, max(0, l - 0.42) * 0.95);
            return [u, mix(c, mix(0x214052, 0x81b5a0, l), salt * 0.78)];
          });
          const row = (offset, c, t) => cols.map(([u, hue]) => [u, 0, v + offset, mix(hue, c, t)]);
          strip(
            [
              row(0, 0x271a29, 0.75),
              row(0.021, 0xffce84, 0.025 + a * 0.095),
              row(1 / 3, 0x29182b, 0.15 + a * 0.22),
            ],
            1,
          );
          if (right < end - 0.5)
            strip(
              [0.002, 0.331].map((t) =>
                [
                  [-0.017, 0x462936],
                  [0, 0x684233],
                ].map(([s, c]) => [right + s, 0.004, v + t, c]),
              ),
              1,
            );

          // Tapered fibres, with occasional split ends and bleached splinters.
          for (let r = 0; r < 2; r++) {
            const b = hash(v + r, left + 12),
              f = hash(left - r, v + 2);
            const start = left + (right - left) * b * 0.65;
            const len = (right - start) * (0.21 + 0.74 * f),
              depth = v + 0.06 + r * 0.086 + b * 0.042;
            const hue = cols[Math.round((n * (start + 0.5 * len - left)) / (right - left))][1];
            const ink = mix(hue, r === 1 ? 0xffcf88 : 0x271329, r === 1 ? 0.09 : 0.38);
            strip(
              [0, 1].map((s) =>
                [0, 0.44, 1].map((t) => [
                  start + t * len,
                  0.006,
                  depth + sin(t * 5 + b) * 0.017 + s * (t === 0.44 ? 0.008 + f * 0.021 : 0.002),
                  ink,
                ]),
              ),
              1,
            );
          }
          left = right;
        }
      }
      x = end;
    }

  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const k = kind(x, z);
      if (!liner && wood(x, z) && !blocked(k) && !clear.has(z * width + x)) {
        const salt = damp(x, z);
        for (const s of [-1, 1]) {
          if (!inside(x + s, z) || !blocked(kind(x + s, z)) || hash(x + s, z) < 0.68) continue;
          saltPatch(
            strip,
            x + s * 0.29,
            0.012,
            z - 0.16 + 0.35 * hash(z, x),
            0.18 + 0.15 * hash(x, z),
            salt > 0.25,
          );
        }
        if (["InsideShip/608", "InsideShip/609"].includes(cells[z * width + x].key)) {
          saltPatch(strip, x, 0.012, z + 0.04, 0.48, salt > 0.4);
        }
      }
      if (!wet(k)) continue;
      const wash = k === "wash" || k === "deep";
      const grid = Array.from({ length: 4 }, (_, j) =>
        Array.from({ length: 4 }, (_, i) => {
          const u = x - 0.5 + i / 3,
            v = z - 0.5 + j / 3;
          let depth = 0,
            total = 0;
          for (let a = floor(u) - 1; a <= floor(u) + 1; a++)
            for (let b = floor(v) - 1; b <= floor(v) + 1; b++) {
              const weight = sat(1 - hypot(a - u, b - v));
              total += weight;
              if (inside(a, b) && ["light", "wash"].includes(kind(a, b))) depth += weight;
            }
          const wave = 0.085 * sin(6 * u + v * 3) + 0.085 * cos(v * 9 + sin(u * 4)) + 0.13 * sin(u * 1.8 - v);
          const c = mix(wash ? 0x10274b : 0x14334e, wash ? 0x28aca7 : 0x218d98, depth / total + wave);
          return [u, 0, v, mix(c, 0x91ffcf, max(0, light(u, v) - 0.6) * 0.85)];
        }),
      );
      strip(grid, 1);
      if (clear.has(z * width + x)) continue;
      const deck = (rows) => strip(rows, 1);
      if (!wash && (x === 0 || x === width - 1 || z === height - 1)) {
        // Broken strakes seen below the water at the perimeter of the hull.
        const dx = x === 0 ? -1 : x === width - 1 ? 1 : 0,
          dz = dx ? 0 : 1;
        deck(
          [
            [0.24, 0x12314e],
            [0.29, 0x215b68],
            [0.34, 0x377975],
            [0.38, 0x194557],
            [0.5, 0x0e233e],
          ].map(([r, c]) => [-0.5, 0, 0.5].map((t) => [x + dx * r + dz * t, 0.004, z + dz * r - dx * t, c])),
        );
        if (hash(z, x) > 0.48) wrack(deck, x + dx * 0.21, 0, z + dz * 0.23, 0.59);
      }
      if (wash) {
        for (const s of [-1, 1])
          if (wood(x + s, z) && hash(x, z + s) > 0.25) {
            wrack(deck, x + s * 0.37, 0, z, 0.77);
            wrack(deck, x + s * 0.42, 0, z - 0.18, 0.55);
          }
      } else if (k === "shade" && hash(x, z) > 0.86) {
        wrack(deck, x, 0, z, 0.58);
        wrack(deck, x - 0.13, 0, z + 0.07, 0.43);
      }
      for (let i = 0; i < 3; i++) {
        if (hash(x - i, z + 2) < 0.34) continue;
        const a = hash(x + i, z - 0.3),
          b = hash(z + i, x + 0.1);
        const c = a > 0.82 ? 0xfff9cf : b > 0.53 ? 0x72ddcf : 0x358694;
        strip(
          [0, 1].map((s) =>
            [-1, -0.5, 0, 0.5, 1].map((t) => [
              x + (a - 0.5) * 0.48 + t * (0.08 + b * 0.22),
              0.009,
              z + (i - 1) * 0.32 + 0.27 * b - 0.13 + 0.042 * t * t + s * (0.002 + 0.018 * (1 - abs(t))),
              c,
            ]),
          ),
          1,
        );
      }
    }
}

// Raised pipe chase between isolated compartments. Bow the jacket between
// collars and roll the edge back into the deck at both sides.
export function chase(strip, x, z, w, d, turn, liner, terminal) {
  const l = turn ? d : w,
    b = turn ? w : d;
  const deck = (rows) => strip(rows, 1);
  const point = (u, h, v, c) => (turn ? [x - v, h, z + u, c] : [x + u, h, z + v, c]);
  const edge = liner ? 0xd39950 : 0x96705a;
  const section = [
    [-0.5, 0, 0x162331],
    [-0.47, 0.32, 0x233244],
    [-0.42, 0.39, edge],
    [-0.37, 0.41, 0x533837],
    [-0.32, 0.32, 0x172c36],
    [0.32, 0.32, 0x172c36],
    [0.37, 0.41, 0x533837],
    [0.42, 0.39, edge],
    [0.47, 0.32, 0x233244],
    [0.5, 0, 0x162331],
  ];
  deck(section.map(([v, h, c]) => [-l / 2, l / 2].map((u) => point(u, h, v * b, c))));
  for (const s of [-1, 1]) {
    const r = s < 0 ? 0.173 : 0.11,
      center = s < 0 ? -0.15 : 0.192;
    const path = [];
    for (let u = -l / 2; u < l / 2; u += 2) {
      const t = min(l / 2, u + 0.5);
      path.push([u, 0], [t - 0.13, 0], [t - 0.092, 0.034], [t + 0.052, 0.034], [t + 0.09, 0]);
    }
    path.push([l / 2 - (terminal ? 0.163 : 0), 0]);
    deck(
      Array.from({ length: 9 }, (_, i) =>
        path.map(([u, lip]) => {
          const a = ((i - 4) * PI) / 8;
          const patina = liner ? 0xcf8649 : mix(0xae5935, 0x357d76, sat(0.3 + 0.55 * sin(u * 1.8 + x + s)));
          return point(
            u,
            0.32 + (r + lip) * cos(a),
            b * center + (r + lip) * sin(a),
            lip ? 0xe4ac69 : mix(0x192734, patina, cos(a)),
          );
        }),
      ),
    );
  }
  if (terminal) {
    deck(
      [
        [-0.29, 0.31, 0x1a2730],
        [-0.206, 0.54, 0x314450],
        [-0.16, 0.562, 0xd59553],
        [-0.098, 0.56, 0x934830],
        [0, 0.42, 0x523638],
        [0, 0, 0x112333],
      ].map(([t, h, c]) =>
        [0.5, 0.39, -0.39, -0.5].map((s) => point(l / 2 + t, abs(s) === 0.5 ? h * 0.65 : h, s * b, c)),
      ),
    );
  }
  if (turn && l >= 4 && !liner && b === 1 && z < l) {
    // Red handwheel with a raised brass boss on the steam line.
    const u = 0.61 + hash(x, z) * 0.59;
    const revolved = (rings, n) =>
      deck(
        rings.map(([r, h, c]) =>
          Array.from({ length: n + 1 }, (_, i) => {
            const a = (i * PI * 2) / n;
            return point(u + r * cos(a), h, -0.08 + r * sin(a), c);
          }),
        ),
      );
    revolved(
      [
        [0.13, 0.45, 0x192b35],
        [0.156, 0.57, 0x417471],
        [0.146, 0.609, 0x112939],
        [0.084, 0.634, 0xc98643],
        [0.084, 0.751, 0xffd272],
        [0.01, 0.751, 0xc98038],
      ],
      10,
    );
    for (let i = 0; i < 5; i++) {
      const a = i * PI * 0.4 + u;
      deck(
        [-0.028, 0.028].map((t) =>
          [0.056, 0.332].map((r) =>
            point(u + r * cos(a) - t * sin(a), 0.68, -0.08 + r * sin(a) + t * cos(a), 0xa12f1d),
          ),
        ),
      );
    }
    revolved(
      [
        [0.34, 0.63, 0x471f32],
        [0.37, 0.67, 0xa23329],
        [0.356, 0.712, 0xff7542],
        [0.313, 0.724, 0xe74720],
        [0.29, 0.69, 0x8c2821],
        [0.3, 0.64, 0x421933],
      ],
      24,
    );
    for (const s of [-1, 1]) wrack(deck, x + s * 0.22, 0.36, z + u - 0.42 * s, 0.53);
  }
}

// Flared frames carrying the rubbing rail and the curved deck knees.
export function ribs(strip, x, z, w, sea, liner, opening) {
  if (opening) return;
  const n = w >= 4 ? 3 : 1,
    gold = sea ? 0x88ba92 : 0xefad60;
  const rib = liner ? 0x96482b : sea ? 0x286361 : 0x427078;
  for (let i = 0; i <= n; i++) {
    const u = x + (i / n - 0.5) * (w - 0.32);
    const sections = [
      [1.14, 0.15, 0.18, gold],
      [1.06, 0.15, 0.175, rib],
      [0.99, 0.12, 0.15, rib],
      [0.87, 0.086, 0.097, 0x243646],
      [0.77, 0.08, 0.092, gold],
      [0.71, 0.08, 0.092, rib],
      [0.27, 0.086, 0.102, rib],
      [0.149, 0.135, 0.145, sea ? 0x6c953f : gold],
      [0, 0.138, 0.15, 0x273042],
    ];
    strip(
      sections.map(([h, b, d, c]) =>
        [-1, -0.6, 0.55, 1].map((s) => [
          u + b * s,
          h,
          z + (abs(s) === 1 ? 0 : d),
          abs(s) === 1 ? 0x162533 : c,
        ]),
      ),
    );
    if (liner) continue;
    const a = hash(u, z);
    for (let j = 0; j < Math.floor(a * 5); j++) {
      const v = u + (j - 1) * 0.031;
      const len = 0.08 + 0.36 * hash(v, z);
      strip(
        [
          [0.716, 0.025, sea ? 0x8eaa65 : 0xcd6934],
          [0.64, 0.022, sea ? 0x497558 : 0x995039],
          [0.62 - len, 0.003, 0x233142],
        ].map(([h, b, c]) => [-1, 1].map((s) => [v + s * b + (h - 0.7) * 0.026, h, z + 0.105, c])),
      );
    }
    if ((sea || a > 0.65) && u > 0.05) {
      const deck = (rows) => strip(rows, 1);
      saltPatch(strip, u, 0.012, z + 0.205, 0.36, sea);
      wrack(deck, u, 0.02, z + 0.14, sea ? 0.8 : 0.58);
    }
  }
}

// Fans of ribbon weed rooted in the damp seam. Keep the fringe against
// the skirting, clear of the centre of even a one-tile passage.
export function wrack(strip, x, y, z, size) {
  for (let i = 0; i < 11; i++) {
    const r = hash(x + i, z),
      a = (i - 5) * 0.31;
    const len = size * (0.14 + 0.34 * r);
    strip(
      [
        [1, 0.002, 0xcad864],
        [0.68, 0.043, 0x73a841],
        [0.36, 0.039, 0x31805c],
        [0, 0.012, 0x113842],
      ].map(([t, b, c]) =>
        [-1, 1].map((s) => [
          x + len * sin(a) * t + b * s * size,
          y + len * (cos(a) * t + 0.13 * sin(t * PI)),
          z + size * (0.09 * sin(i * 17) + 0.103 * t * t + 0.03 * s),
          c,
        ]),
      ),
    );
  }
}

export function doorway(strip, x, f, locked, sea, liner, south) {
  const gold = sea ? 0x9be6cb : 0xffca72;
  const wood = liner ? 0xad522b : 0x864131;
  const path = [
    [-1, 0, 0],
    [-1, 0.15, 0],
    [-1, 0.79, 0],
  ];
  for (let i = 1; i < 12; i++) {
    const a = (i * PI) / 12;
    path.push([-cos(a), 0.79, sin(a)]);
  }
  path.push([1, 0.79, 0], [1, 0.15, 0], [1, 0, 0]);
  const face = south ? 0.14 : 0.09;
  strip(
    [
      [0.5, -0.05, 0x243343],
      [0.495, face - 0.05, wood],
      [0.465, face, gold],
      [0.432, face, wood],
      [0.395, face - 0.014, wood],
      [0.378, face, gold],
      [0.354, face - 0.02, 0x713c2d],
      [0.35, -0.08, 0x111f30],
    ].map(([r, d, c]) => path.map(([s, y, h]) => [x + s * r, y + h * r, f + d, c])),
  );
  if (!south || locked) {
    strip(
      [-0.35, 0.35].map((s) =>
        [0, 0.42, 0.81, 1].map((t) => [
          x + s,
          t,
          f - 0.035,
          locked ? (t === 0.81 ? 0x4b8282 : 0x203643) : t === 0 ? 0x263849 : 0x0c1424,
        ]),
      ),
    );
    if (locked) {
      strip(
        [0.57, 0.48, 0.41].map((h, i) =>
          [-1, 1].map((s) => [x + 0.15 + s * 0.112, h, f - 0.015, i === 1 ? gold : wood]),
        ),
      );
      // Lock plate on the reverse for cabins entered from the north.
      if (south)
        strip(
          [1.12, 1.18, 1.235].map((h, i) =>
            [-1, 1].map((s) => [x + s * 0.11, h, f - 0.061, i === 1 ? gold : wood]),
          ),
        );
    }
  }
  for (const s of [-1, 1]) {
    strip(
      [
        [0.23, 0.061, wood],
        [0.18, 0.069, gold],
        [0.145, 0.069, wood],
        [0, 0.069, 0x222c38],
      ].map(([h, b, c]) => [-1, 1].map((t) => [x + s * 0.426 + t * b, h, f + face + 0.01, c])),
    );
  }
}

export function wreckage(strip, x, z, wet) {
  // Three overlapping broken strakes with staggered splintered ends.
  for (let i = 0; i < 3; i++) {
    const a = hash(x + i, z) * 1.2 - 0.6 + i * 1.56;
    const timber = wet ? 0x568777 : i === 1 ? 0xb06032 : 0x8c5038;
    strip(
      Array.from({ length: 8 }, (_, j) => {
        const v = (j - 3.5) * 0.046;
        return [-1, -0.76, 0.72, 1].map((s, k) => {
          const u = s * (abs(s) === 1 ? 0.29 + 0.106 * hash(x + j, z + i + s) : 0.32);
          return [
            x + cos(a) * u - sin(a) * v,
            0.09 + i * 0.092 + u * 0.18 + (j === 7 ? -0.067 : 0),
            z + sin(a) * u + cos(a) * v,
            j === 7 ? 0x3a2930 : k === 3 || j === 0 ? 0xf5bc76 : mix(timber, 0x372b34, 0.27 * hash(j, i)),
          ];
        });
      }),
    );
  }
  wrack(strip, x - 0.16, 0, z + 0.25, wet ? 0.82 : 0.5);
}

// Cork float, its canvas cover bound in four pale bands. The centre
// stays open so the underlying boards show through from above.
export function lifebuoy(strip, x, y, z, phase) {
  for (let j = 0; j < 8; j++) {
    const band = j % 2 === 0;
    const profile = [
      [0.335, 0, 0x472934],
      [0.37, 0.068, band ? 0xb69973 : 0xb43a22],
      [0.325, 0.134, band ? 0xfff4cd : 0xff8345],
      [0.249, 0.132, band ? 0xe9cca0 : 0xd3462b],
      [0.205, 0.067, band ? 0x9f7855 : 0x8f2e25],
      [0.213, 0, 0x392635],
    ];
    strip(
      profile.map(([r, h, c]) =>
        Array.from({ length: band ? 3 : 6 }, (_, i) => {
          const a = phase + (floor(j / 2) * PI) / 2 + (band ? i * 0.155 : 0.31 + (i * (PI / 2 - 0.31)) / 5);
          return [x + r * cos(a), y + h, z + r * sin(a), c];
        }),
      ),
    );
  }
}

// Salt crust collects in the caulking along the edges. Keep the chips
// together with a larger tide stain instead of scattering them evenly.
export function saltPatch(strip, x, y, z, r, sea) {
  const dark = sea ? 0x486458 : 0x854934;
  const ochre = sea ? 0x789242 : 0xba6336;
  const crust = sea ? 0xdadb8a : 0xf9c586;
  for (let i = 0; i < 7; i++) {
    const a = hash(x + i, z),
      b = hash(x - i, z + 1);
    const u = x + (a - 0.5) * r,
      v = z + (b - 0.5) * r * 0.62;
    const len = r * (i < 3 ? 0.18 + 0.22 * b : 0.035 + a * 0.056),
      depth = len * (0.18 + 0.36 * a);
    const c = i < 2 ? dark : i < 5 ? ochre : crust;
    strip(
      [
        [-1, 0.35],
        [0, 1],
        [1, 0.57],
      ].map(([t, w]) =>
        [-1, 1].map((s) => [
          u + len * (s * w + 0.48 * sin(x * 17 + z) * t),
          y + i * 0.002 + (t === 0 ? 0.009 : 0),
          v + depth * t,
          t < 0 ? mix(c, crust, 0.18) : c,
        ]),
      ),
      1,
    );
  }
}
