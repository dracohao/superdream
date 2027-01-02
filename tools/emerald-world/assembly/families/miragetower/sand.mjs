import { grain, tint } from "./relief.mjs";

const { sin, cos, hypot, floor, round, max, min } = Math;
const clamp = (t) => max(0, min(1, t));
const solid = (t) => ["side", "wall", "parapet", "rock"].includes(t);
const broken = (t) => ["hole", "crack"].includes(t);

export function sand(m, at, high, x, z, type, seed, reserved) {
  const near = (u, v) => at(x + u, z + v);
  const risk = [-1, 0, 1].some((u) => [-1, 0, 1].some((v) => broken(near(u, v))));
  const r = grain(x + seed, z),
    q = grain(z, x);
  const sunlit = high(x, z);
  const dune = (a, b) => Number(at(a, b) === "sand" || high(a, b));
  // Sample in world space; let the pale sand advance in hooked tongues
  // between the shadowed lee of one course and the next.
  function sample(a, b) {
    const line = b + 0.18 * sin(2 * a + b) + 0.06 * sin(5 * a - 3 * b);
    const u = a + 0.24 * sin(line * 4) + 0.1 * cos(a + line * 8);
    const v = line + 0.13 * cos(a * 3 + b);
    const i = floor(u),
      j = floor(v),
      t = u - i,
      l = v - j;
    const dust =
      (1 - t) * ((1 - l) * dune(i, j) + l * dune(i, j + 1)) +
      t * ((1 - l) * dune(i + 1, j) + l * dune(i + 1, j + 1));
    const amount = clamp(1.65 * dust - 0.33 + 0.14 * sin(line * 19));
    const ripple = sin(line * 10 + sin(a * 3 + b));
    let shade = 0,
      pit = 0;
    const ax = round(a),
      az = round(b);
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const kind = at(ax + dx, az + dz);
        if (!solid(kind) && !broken(kind)) continue;
        const du = ax + dx - a,
          dv = az + dz - b;
        const dist = hypot(max(0, Math.abs(du) - 0.42), max(0, Math.abs(dv) - 0.42));
        if (broken(kind)) pit = max(pit, clamp(1 - dist * 3));
        else {
          const wear = 0.1 * sin(a * 10 + b * 4) + 0.07 * sin(17 * b - a);
          shade = max(
            shade,
            clamp(1.05 - dist * (du > 0 ? 1.13 : 1.82) + wear) * (kind === "parapet" ? 0.68 : 1),
          );
        }
      }
    const ray = clamp(0.76 + 0.29 * sin(0.86 * a + 0.56 * b + seed) + 0.16 * sin(b * 1.7 - a * 0.54));
    // Ragged penumbra from the shattered outer course. Keep the
    // dais in a separate, brighter pool of reflected sand light.
    const scallop = 0.3 * sin(3 * b + a) + 0.17 * cos(a * 5 - 6 * b) + 0.085 * sin(line * 14);
    const cut = clamp(0.65 + 1.28 * sin(0.67 * a + 0.39 * b + seed) + scallop);
    const k =
      0.71 +
      0.21 * ray +
      0.11 * grain(a, b) +
      amount * (0.07 * ripple + 0.04 * sin(line * 22)) +
      (sunlit ? 0.19 : 0.16 * cut);
    if (!sunlit) shade = max(shade, 0.28 * (1 - cut));
    const c = tint(sunlit ? 0xe8ab62 : 0xc18559, k, sunlit ? 0xffdf94 : 0xf4bc71, amount);
    return { color: tint(tint(c, 1, 0xa35742, 0.78 * pit), 1, 0x502f41, shade * 0.81), amount, shade };
  }
  m.frame(x, z, 0, 0, 1);
  const n = 4,
    grid = [];
  for (let i = 0; i <= n; i++)
    for (let j = 0; j <= n; j++) {
      const u = i / n - 0.5,
        v = j / n - 0.5;
      const { color } = sample(x + u, z + v);
      const id = m.point(u, 0, v, color);
      if (i && j) m.quad(grid.at(-n - 2), grid.at(-n - 1), id, grid.at(-1));
      grid.push(id);
    }
  if (reserved(x, z) && type === "floor" && !sunlit && !risk) {
    for (let j = 0; j < 6; j++) {
      const u = grain(j + x, z) - 0.5,
        v = grain(z + j, x + seed) - 0.5,
        d = 0.012 + grain(u, v) * 0.031;
      const c = sample(x + u, z + v).color;
      m.tri(
        m.point(u - d, 0.004, v, c, 0.62),
        m.point(u + d, 0.004, v + d * 0.52, c, 1.42),
        m.point(u, 0.004, v - d, c, 0.87),
      );
    }
  }
  if (reserved(x, z) || broken(type) || ["ladder", "rock", "exit", "sill"].includes(type)) return;
  const center = sample(x, z);
  if (!risk && center.amount < 0.23 && r > 0.32 && !sunlit) {
    // Exposed pavement. Scour one corner down into the surrounding grit.
    m.frame(x, z, 0.0015, 0.13 * (q - 0.5), 1);
    const c = center.color;
    m.carve(
      0,
      0,
      [
        [-0.46, -0.32 * r],
        [-0.45, 0.21],
        [-0.31, 0.43],
        [0.36 * q, 0.45],
        [0.45, 0.24],
        [0.41, -0.37 * q],
        [0.1, -0.45],
        [-0.28, -0.43],
      ],
      [
        [0, 1, tint(c, 0.7)],
        [0.005, 0.96, tint(c, 1.15)],
        [0.006, 0.9, tint(c, 0.91 + 0.19 * q)],
      ],
    );
  }
  // Sloping crescent lips. The narrow ochre underside curls back below
  // the floor at each tip, leaving isolated threads between the scallops.
  if (
    at(x - 1, z) !== "void" &&
    at(x + 1, z) !== "void" &&
    !risk &&
    !reserved(x - 1, z) &&
    !reserved(x + 1, z) &&
    r > 0.26 &&
    (center.amount > 0.22 || center.shade > 0.29)
  ) {
    m.frame(x, z, 0, -0.36 + 0.48 * q, 1);
    for (let j = 0; j < (q > 0.42 ? 2 : 1); j++) {
      const offset = (q - 0.5) * 0.42 + j * 0.21;
      const w = (0.46 + r * 0.39) * (1 - 0.26 * j);
      m.band(
        Array.from({ length: 9 }, (_, i) => {
          const t = i / 4 - 1,
            u = w * t,
            v = offset + (0.25 - r * 0.42) * t * t + 0.058 * sin(t * 3 + q * 7);
          const a = 1.001 - t * t,
            h = (0.034 + 0.053 * center.shade) * (1 - 0.43 * j) * a - 0.008;
          const { color } = sample(x + u, z + v);
          return [
            [u, -0.006, v + 0.174 * a, color],
            [u, h * 0.45, v + 0.073 * a, color, 0.83],
            [u, h, v, color, 1.22],
            [u, h * 0.77, v - 0.049 * a, color, 1.09],
            [u, -0.006, v - 0.21 * a, color],
          ];
        }),
      );
    }
  }
  if (risk) return;
  // Sand heaped against the windward foot of a course. The leading
  // fringe lies across the flagstones, the tail breaks into grit.
  const side = solid(near(0, -1)) ? -1 : 1;
  if (solid(near(0, side)) && r > 0.58 && grain(x + seed - 1, z) <= 0.58 && center.amount > 0.13) {
    const extent = (sign) =>
      ["floor", "sand"].includes(near(sign, 0)) && !reserved(x + sign, z) && solid(near(sign, side))
        ? 1.22
        : 0.46;
    const l = extent(-side),
      w = extent(side);
    m.frame(x, z, 0, side === 1 ? 0 : Math.PI, 1);
    m.band(
      Array.from({ length: 16 }, (_, i) => {
        const t = i / 15,
          u = (l + w) * t - l,
          a = 0.001 + sin(t * Math.PI);
        const edge = 0.46 - a * (0.21 + 0.26 * q + 0.09 * sin(8 * t + q * 12) + 0.035 * sin(16 * t + r * 7));
        const lip = sample(x + side * u, z + side * edge).color;
        const h = (0.08 + 0.06 * q) * a * a;
        return [
          [u, h, 0.49, lip, 0.7],
          [u, h * 0.87, 0.45, lip, 1.06],
          [u, h * 0.39, edge + 0.034, lip, 1.34],
          [u, h * 0.24, edge, lip, 1.16],
          [u, -0.006, edge - 0.058, lip, 0.74],
        ];
      }),
    );
  }
  for (let j = 0; j < 9; j++) {
    const u = grain(j + x, z) - 0.5,
      v = grain(z + j, x + seed) - 0.5;
    const { color, shade } = sample(x + u, z + v);
    const d = (j < 2 ? 0.062 : 0.026) * (0.52 + grain(u, v)) * (1 + shade);
    m.frame(x + u * 0.84, z + v * 0.84, 0.009, grain(v, u) * 2, 1);
    if (j < 1)
      m.oval(
        0,
        0,
        d,
        0.66 * d,
        [
          [-0.008, 1, tint(color, 0.55)],
          [d * 0.4, 0.71, tint(color, 1.27)],
        ],
        5,
        0.32,
      );
    else
      m.tri(
        m.point(-d, 0, 0, color, 0.68),
        m.point(d, 0, d * 0.54, color, 1.5),
        m.point(d * 0.32, 0, -d * 0.64, color, 1.21),
      );
  }
}
