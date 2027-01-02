import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  Float32BufferAttribute,
  PlaneGeometry,
  QuadraticBezierCurve3,
  TubeGeometry,
  Vector3,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const ink = 0x31273f,
  plum = 0x654265,
  wine = 0x963e60,
  gold = 0xe3af60;
const jade = 0x367779,
  mint = 0x93d9bf,
  ivory = 0xffe3a2;

// Full secondary codes. The Building border is void, never an extra floor.
const roles = new Map();
function register(role, layer, codes, behavior = 0) {
  for (const code of codes) roles.set("BattlePike/" + code, { role, layer, behavior });
}
const range = (first, n) => Array.from({ length: n }, (_, i) => first + i);
register("crown", 0, range(672, 16));
register("wall", 1, [...range(688, 10), 701, 702, 703]);
register("jamb", 1, [698, 700], 105);
register("door", 1, [699], 105);
register("panel", 1, [808, 809, 810, 811, 812, 816, 818, 819, 820]);
register("sign", 0, [817], 131);
register("rail", 1, [524, 525, 540, 542, 548, 549, 556, 557, 572, 573, 574, 732, 761, 796]);
register("pier", 0, [731]);
register(
  "stone",
  0,
  [516, 517, 518, 532, 534, 564, 565, 567, 705, 706, 707, 708, 724, 725, 729, 730, 733, 781, 788, 795],
);
register("runner", 0, [734, 735, ...range(736, 9), 749, 750, 751, 764]);
register("exit", 0, [792, 793, 794], 101);
register("apron", 1, [800, 801, 802, 824, 825, 826, 827, 828]);
register("dais", 0, [832, 833, 834, 840, 841, 842, 848, 849, 850, 856, 857, 858]);

export function paint({ width, height, cells, border, actors, exits }, scene) {
  scene.userData.indoor = true;
  if (border.some((c) => c.key !== "Building/1")) throw Error("Unknown Pike border");
  const reserved = new Set([...actors, ...exits].map((p) => p.z * width + p.x));
  const kinds = cells.map((c, i) => {
    const spec = roles.get(c.key);
    if (!spec || spec.layer !== c.layer || spec.behavior !== c.behavior || ![0, 3].includes(c.elevation))
      throw Error("Unsupported Pike cell " + c.key);
    if (reserved.has(i) && c.collision) return "clear";
    if (!c.collision) return c.elevation === 3 ? spec.role : "clear";
    return spec.role === "door" ? "wall" : spec.role;
  });
  const at = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? z * width + x : -1);
  const kind = (x, z) => kinds[at(x, z)];
  const code = (x, z) => cells[at(x, z)]?.word & 1023;
  const solid = (x, z) => cells[at(x, z)]?.collision && !reserved.has(at(x, z));
  const box = (x, y, z, w, h, d, color) =>
    sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 3)), color, x, y, z);
  const flat = (x, z, w, d, color, y = 0.009) =>
    sculpt(
      scene,
      new PlaneGeometry(w, d, Math.ceil(w / 3), Math.ceil(d / 3)).rotateX(-Math.PI / 2),
      color,
      x,
      y,
      z,
      1,
    );
  function bow(a, b, c, r, color) {
    const path = new QuadraticBezierCurve3(...[a, b, c].map((p) => new Vector3(...p)));
    sculpt(scene, new TubeGeometry(path, 10, r, 6), color, 0, 0, 0);
  }
  // Sweep a coloured section. Shared edges carry the satin and metal rolls
  // through the brush's batch cuts without adding another material.
  function sweep(x, z, section, steps, sample, field = 0) {
    const positions = [],
      colors = [],
      indices = [];
    for (const row of section)
      for (let i = 0; i <= steps; i++) {
        const [u, v, w, tint] = sample(row, i / steps, i);
        const k = positions.length / 3;
        positions.push(u, v, w);
        colors.push(...new Color(tint).toArray());
        if (i && k > steps) indices.push(k - steps - 2, k - steps - 1, k, k - steps - 2, k, k - 1);
      }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    return sculpt(scene, g, 0xffffff, x, 0, z, field);
  }
  function casework(x, z, w, h, d, color) {
    const g = new BoxGeometry(w, h, d, Math.ceil(w / 3)),
      shade = [];
    for (let i = 0; i < g.attributes.position.count; i++) {
      const k = g.attributes.position.getY(i) > 0 ? 1 : 0.36;
      shade.push(k, k, k);
    }
    g.setAttribute("color", new Float32BufferAttribute(shade, 3));
    sculpt(scene, g, color, x, h / 2, z);
  }
  function pier(x, z, w) {
    casework(x, z, w * 0.77, 0.9, 0.82, jade);
    // Broad chamfer turning into a recessed enamel table.
    const corners = [
      [-1, 1],
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ];
    sweep(
      x,
      z,
      [
        [0, 0.845, 0x784034],
        [0, 0.905, gold],
        [0.05, 0.955, ivory],
        [0.09, 0.955, gold],
        [0.116, 0.932, ink],
      ],
      4,
      ([cut, y, c], t, i) => {
        const [u, v] = corners[i];
        return [u * (w * 0.425 - cut), y, v * (0.435 - cut), c];
      },
    );
    sculpt(scene, new PlaneGeometry(w * 0.85 - 0.232, 0.638).rotateX(-Math.PI / 2), jade, x, 0.932, z);
  }
  function post(x, z, h) {
    // Turned foot, dark enamel stem, worn brass collar and inset cabochon.
    sweep(
      x,
      z,
      [
        [0.14, 0, ink],
        [0.14, 0.065, 0x77404b],
        [0.103, 0.102, 0x915040],
        [0.082, h - 0.07, ink],
        [0.15, h, 0x884736],
        [0.135, h + 0.075, ivory],
        [0.085, h + 0.116, gold],
        [0.075, h + 0.168, jade],
        [0.034, h + 0.22, mint],
      ],
      8,
      ([r, y, c], t) => [r * Math.sin(t * 2 * Math.PI), y, r * Math.cos(t * 2 * Math.PI), c],
    );
    sculpt(scene, new CircleGeometry(0.034, 8).rotateX(-Math.PI / 2), mint, x, h + 0.22, z);
  }
  function rail(x, z, w) {
    flat(x, z, w, 0.61, 0x675168);
    const l = x - w / 2 + 0.16,
      r = x + w / 2 - 0.16;
    post(l, z, 0.59);
    post(r, z, 0.59);
    for (const y of [0.29, 0.55]) {
      bow([l, y, z], [x, y - 0.19, z + 0.39], [r, y, z], y > 0.4 ? 0.052 : 0.032, y > 0.4 ? gold : jade);
    }
  }
  function portal(x, z) {
    // The reveal ends behind the walkable square. Follow the vault with
    // the shadow instead of showing the corners of a rectangular backboard.
    sweep(
      x,
      z,
      [
        [0, 0x30223e],
        [1, 0x100f23],
      ],
      16,
      ([v, c], t) => {
        const a = Math.PI * t;
        return [-0.73 * Math.cos(a), v * (1.12 + 0.68 * Math.sin(a)), -0.68, c];
      },
    );
    // A rolled brass rim around a wine silk cove, with a jade inner lip.
    sweep(
      x,
      z,
      [
        [1.03, -0.744, ink],
        [1.01, -0.632, 0x874344],
        [0.97, -0.572, ivory],
        [0.92, -0.56, gold],
        [0.89, -0.61, 0x692b44],
        [0.83, -0.574, 0xd35b76],
        [0.77, -0.59, wine],
        [0.735, -0.635, ink],
        [0.71, -0.59, mint],
        [0.67, -0.575, jade],
        [0.64, -0.69, ink],
      ],
      20,
      ([r, d, c], t) => {
        const a = Math.PI * t;
        return [r * Math.cos(a), 1.12 + 0.86 * r * Math.sin(a), d, c];
      },
    );
    for (const s of [-1, 1]) {
      const j = x + s * 0.83;
      box(j, 0.57, z - 0.14, 0.43, 1.14, 0.99, plum);
      // Gather the folds towards the post, then let the hem flare out.
      const pleats = [
        [0, 0, 0x501e39],
        [0.13, 0.042, wine],
        [0.24, 0.061, 0xf5878a],
        [0.38, 0.035, wine],
        [0.49, 0.01, 0x5b203f],
        [0.7, 0.068, 0xcb5072],
        [0.81, 0.063, wine],
        [1, 0, 0x4b223e],
      ];
      sweep(
        x,
        z,
        [
          [0.12, 0.45, 0.37],
          [0.2, 0.43, 0.37],
          [0.8, 0.29, 0.39],
          [1.145, 0.43, 0.362],
          [1.15, 0.43, -0.18, true],
          [1.145, 0.43, -0.6, true],
        ],
        pleats.length - 1,
        ([y, w, d, top], t, i) => {
          const [u, f, c] = pleats[i];
          return [0.83 + w * (u - 0.5), y + (top ? f : 0), d + (top ? 0 : f), c];
        },
      ).scale.x = s;
      sweep(
        j,
        z,
        [
          [1.09, 0.425, 0.349, 0x53233d],
          [1.12, 0.45, 0.39, gold],
          [1.15, 0.45, 0.39, ivory],
          [1.17, 0.425, 0.31, 0x934444],
        ],
        1,
        ([y, w, d, c], t) => [(t - 0.5) * w, y, d, c],
      );
      post(j, z + 0.33, 1.13);
    }
    sweep(
      x,
      z,
      [
        [-0.69, 0x17182f],
        [-0.35, 0x183248],
        [0.19, jade],
        [0.5, 0x255361],
      ],
      1,
      ([d, c], t) => [(0.5 - t) * 0.98, 0.009, d, c],
      1,
    );
    flat(x, z + 0.36, 0.95, 0.065, ivory, 0.018);
  }

  flat((width - 1) / 2, (height - 1) / 2, width, height, 0xb096a1, 0);
  // Preserve the low contrast across the open concourse. Group only matching
  // spans, breaking at walkable gaps even when the pier key is unchanged.
  for (let z = 0; z < height; z++) {
    for (let a = 0, b; a < width; a = b) {
      const role = kind(a, z),
        blocked = solid(a, z);
      b = a + 1;
      while (b < width && kind(b, z) === role && solid(b, z) === blocked) b++;
      const w = b - a,
        x = (a + b - 1) / 2;
      if (blocked) {
        if (role === "rail") rail(x, z, w);
        else if (role === "pier") pier(x, z, w);
        else if (role === "jamb") {
          box(x, 0.26, z, w, 0.52, 0.64, ink);
        } else {
          const high = role === "crown",
            panel = role === "panel" || role === "sign";
          const h = high ? 2.18 : panel ? 1.32 : 1.97;
          const setback = role === "wall" ? 0.25 : 0.09;
          casework(x, z - setback / 2, w, h, 1 - setback, high ? ink : panel ? jade : plum);
          box(x, h, z - setback / 2, w, 0.08, 1 - setback, high ? plum : ink);
          sweep(
            x,
            z + 0.5 - setback,
            [
              [-0.065, 0.002, ink],
              [-0.023, 0.025, 0x995032],
              [0.013, 0.025, ivory],
              [0.032, 0, gold],
            ],
            Math.ceil(w / 3),
            ([y, d, c], t) => [(t - 0.5) * w, h - 0.18 + y, d, c],
          );
          if (role === "sign") {
            box(x, 0.72, z + 0.44, 0.74, 0.5, 0.06, ink);
            for (const y of [0.63, 0.79]) box(x, y, z + 0.48, 0.5, 0.04, 0.025, ivory);
          }
        }
      } else if (
        role === "door" &&
        w === 1 &&
        kind(x - 1, z) === "jamb" &&
        kind(x + 1, z) === "jamb" &&
        solid(x - 1, z) &&
        solid(x + 1, z) &&
        code(x - 1, z) === 698 &&
        code(x + 1, z) === 700 &&
        solid(x, z - 1) &&
        kind(x, z - 1) === "wall"
      ) {
        portal(x, z);
      } else if (
        role === "runner" &&
        code(a, z) === 736 &&
        code(b - 1, z) === 738 &&
        w >= 3 &&
        cells.slice(at(a, z) + 1, at(b - 1, z)).every((c) => c.key === "BattlePike/737")
      ) {
        flat(x, z, w, 0.91, jade);
        for (const side of [-1, 1]) {
          flat(x, z + side * 0.36, w, 0.045, gold, 0.016);
          flat(x + side * 0.21, z, 0.51, 0.095, ivory, 0.022).rotation.y = -side * 0.55;
        }
      } else if (role === "apron") flat(x, z, w, 0.86, 0x927589);
    }
  }

  // Inlays can pass beneath actors and exit triggers. Trace the middle
  // stripe between its two selvages, including short and extended rugs.
  const borders = new Map([
    [740, [739, 741]],
    [764, [734, 735]],
    [744, [742, 743]],
    [750, [749, 751]],
    [793, [792, 794]],
    [833, [832, 834]],
    [841, [840, 842]],
    [849, [848, 850]],
    [857, [856, 858]],
  ]);
  function stripe(x, z) {
    const edges = borders.get(code(x, z));
    return (
      edges &&
      edges[0] === code(x - 1, z) &&
      edges[1] === code(x + 1, z) &&
      [-1, 0, 1].every((dx) => {
        const c = cells[at(x + dx, z)];
        return !c.collision && c.elevation === 3;
      })
    );
  }
  for (let x = 1; x < width - 1; x++)
    for (let z = 0; z < height; z++) {
      if (!stripe(x, z)) continue;
      const start = z;
      while (stripe(x, z + 1)) z++;
      const center = (start + z) / 2,
        length = z - start + 1;
      const dais = code(x, start) === 833,
        south = code(x, z) === 793 || (start > 0 && kind(x, start - 1) !== "door" && !dais);
      flat(x, center, 2.94, length, ink);
      // Nap darkens under the binding. Keep the original inlays above it.
      const pile = dais ? [0x153748, 0x489a94, jade] : [0x501d3c, 0xb74766, wine];
      sweep(
        x,
        center,
        [
          [-1.36, 0],
          [-1.21, 1],
          [-1.13, 0],
          [-1.08, 1],
          [-0.94, 2],
          [0.94, 2],
          [1.08, 1],
          [1.13, 0],
          [1.21, 1],
          [1.36, 0],
        ],
        Math.ceil(length / 3),
        ([u, k], t) => [u, 0.015, (t - 0.5) * length, pile[k]],
        1,
      );
      for (const s of [-1, 1]) {
        flat(x + s * 1.24, center, 0.06, length, gold, 0.021);
        if (!dais)
          flat(x + s * 0.21, center, 0.51, 0.095, ivory, 0.024).rotation.y = s * (south ? 1 : -1) * 0.55;
      }
      if (dais) {
        flat(x, center, 1.36, 1.36, gold, 0.028).rotation.y = Math.PI / 4;
        flat(x, center, 1.2, 1.2, ink, 0.034).rotation.y = Math.PI / 4;
        sweep(
          x,
          center,
          [
            [0.51, 0.04, jade],
            [0.39, 0.047, mint],
          ],
          4,
          ([r, y, c], t) => [r * Math.sin(t * 2 * Math.PI), y, r * Math.cos(t * 2 * Math.PI), c],
          1,
        );
        flat(x, center, 0.552, 0.552, mint, 0.047).rotation.y = Math.PI / 4;
      }
    }
}
