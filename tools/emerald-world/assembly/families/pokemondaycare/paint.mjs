import { BoxGeometry, CylinderGeometry, Group, PlaneGeometry, SphereGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { sculpt } from "../../brush/brush.mjs";

const oak = 0xb47446,
  cane = 0xe5a95f,
  flax = 0xffdf99,
  milk = 0xfff0cc;
const pine = 0x357668,
  jade = 0x6bbb91,
  pool = 0x93d7d0,
  poppy = 0xe27658;

function box(g, color, x, y, z, w, h, d, radius = 0) {
  const shape = radius
    ? new RoundedBoxGeometry(w, h, d, 1, radius)
    : new BoxGeometry(w, h, d, Math.ceil(w), 1, Math.ceil(d));
  return sculpt(g, shape, color, x, y, z);
}

function oval(g, color, x, y, z, w, h, d) {
  return sculpt(g, new SphereGeometry(1, 12, 8).scale(w, h, d), color, x, y, z);
}

function cot(g, depth, quilt) {
  // Stagger the uprights between honey and straw courses.
  box(g, oak, 0, 0.18, 0, 1.73, 0.32, depth - 0.26, 0.14);
  for (let i = 0; i < 3; i++)
    box(g, i === 1 ? cane : flax, 0, 0.16 + i * 0.105, 0, 1.82, 0.09, depth - 0.18, 0.045);
  for (const side of [-1, 1]) {
    for (let i = -4; i <= 4; i++)
      box(g, i % 2 ? cane : oak, i * 0.19, 0.26, side * (depth / 2 - 0.09), 0.055, 0.32, 0.042).rotation.z =
        i % 2 ? 0.17 : -0.17;
    box(g, cane, side * 0.88, 0.43, 0, 0.09, 0.1, depth - 0.13, 0.04);
  }
  box(g, milk, 0, 0.415, 0, 1.69, 0.18, depth - 0.26, 0.09);
  const length = depth - 0.32;
  box(g, quilt, 0.29, 0.5, 0, 1.08, 0.105, length, 0.05);
  box(g, milk, -0.23, 0.528, 0, 0.13, 0.09, length, 0.04);
  oval(g, milk, -0.56, 0.53, 0, 0.225, 0.113, length * 0.44);
  for (const side of [-1, 1])
    box(g, flax, 0.51, 0.557, side * 0.083, 0.24, 0.018, 0.074).rotation.y = side * 0.63;
}

function planter(g) {
  sculpt(g, new CylinderGeometry(0.29, 0.19, 0.4, 10), poppy, 0, 0.2, 0);
  sculpt(g, new CylinderGeometry(0.32, 0.32, 0.09, 10), flax, 0, 0.38, 0);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    const leaf = oval(
      g,
      i % 2 ? pine : jade,
      0.17 * Math.cos(a),
      0.59 + 0.04 * i,
      0.17 * Math.sin(a),
      0.11,
      0.29,
      0.105,
    );
    leaf.rotation.set(0, -a, -0.65, "YXZ");
  }
}

export function paint(reading, scene) {
  const { width, height, cells, actors, exits } = reading;
  scene.userData.indoor = true;
  const cell = (x, z) => (x >= 0 && x < width && z >= 0 && z < height ? cells[z * width + x] : null);
  const open = new Set([...actors, ...exits].map(({ x, z }) => z * width + x));
  const day = (x, z, ...codes) => codes.some((n) => cell(x, z)?.key === "PokemonDayCare/" + n);
  const solid = (x, z) => cell(x, z)?.collision > 0 && cell(x, z).elevation === 0 && !open.has(z * width + x);
  const matches = (x, z, ...codes) => solid(x, z) && day(x, z, ...codes);
  function feature(name, x, z) {
    const g = new Group();
    g.name = name;
    g.position.set(x, 0, z);
    scene.add(g);
    return g;
  }
  function flat(color, x, z, w, d, y) {
    const plane = new PlaneGeometry(w, d, Math.ceil(w), Math.ceil(d)).rotateX(-Math.PI / 2);
    sculpt(scene, plane, color, x, y, z, 1);
  }
  function runs(z, test, draw) {
    for (let x = 0; x < width;) {
      if (!test(x)) {
        x++;
        continue;
      }
      const start = x++;
      while (x < width && test(x)) x++;
      draw((start + x - 1) / 2, x - start);
    }
  }

  // Pale boards and a bound play mat. Continue the nap across shadow variants.
  flat(0xc59868, (width - 1) / 2, (height - 1) / 2, width, height, -0.008);
  const mat = (x, z) =>
    cell(x, z)?.elevation === 3 &&
    !cell(x, z).collision &&
    (day(x, z, 516, 568, 569) || (day(x, z, 560) && day(x - 1, z, 568)));
  for (let z = 0; z < height; z++) {
    for (let i = 0; i < 2; i++)
      flat([0xf7dda8, 0xf6d69d, 0xffe5b3][(z + i) % 3], (width - 1) / 2, z + i * 0.5 - 0.25, width, 0.49, 0);
    runs(
      z,
      (x) => mat(x, z),
      (x, w) => {
        flat(pine, x, z, w, 1, 0.006);
        flat(pool, x, z, w - 0.18, 1, 0.011);
        for (const s of [-1, 1])
          runs(
            z,
            (u) => mat(u, z) && !mat(u, z + s) && Math.abs(u - x) < w / 2,
            (u, n) => flat(pine, u, z + s * 0.45, n, 0.1, 0.016),
          );
      },
    );
    runs(
      z,
      (x) => matches(x, z, 544, 545, 547, 558),
      (x, w) => {
        const g = feature("counter", x, z);
        box(g, pine, 0, 0.32, 0, w - 0.12, 0.64, 0.72);
        box(g, jade, 0, 0.34, 0.36, w - 0.24, 0.43, 0.04);
        box(g, cane, 0, 0.67, 0, w, 0.14, 0.87, 0.06);
        box(g, flax, 0, 0.742, 0, w - 0.1, 0.02, 0.72);
      },
    );
    runs(
      z,
      (x) => matches(x, z, 576, 577),
      (x, w) => {
        const g = feature("rail", x, z);
        box(g, jade, 0, 0.18, 0, w, 0.36, 0.42);
        box(g, flax, 0, 0.39, 0, w, 0.09, 0.5, 0.04);
      },
    );
    runs(
      z,
      (x) => matches(x, z, 520, 521, 522, 524, 525, 527, 565, 566, 567),
      (x, w) => {
        const g = feature("wall", x, z);
        box(g, milk, 0, 1.11, 0, w, 2.22, 0.68);
        box(g, jade, 0, 0.49, 0.36, w, 0.98, 0.09);
        box(g, pine, 0, 1, 0.4, w, 0.09, 0.13);
        box(g, cane, 0, 2.22, 0, w, 0.12, 0.78);
      },
    );
    runs(
      z,
      (x) => matches(x, z, 528, 529, 531, 533, 535, 539, 540, 548),
      (x, w) => {
        const g = feature("cupboard", x, z);
        box(g, oak, 0, 0.4, 0, w - 0.06, 0.8, 0.83);
        box(g, flax, 0, 0.82, 0, w, 0.09, 0.92, 0.04);
        for (const s of [-1, 1]) {
          box(g, cane, (s * w) / 4, 0.42, 0.42, w / 2 - 0.09, 0.61, 0.05);
          oval(g, milk, s * 0.11, 0.5, 0.46, 0.046, 0.046, 0.03);
        }
      },
    );

    for (let x = 0; x < width; x++) {
      if (matches(x, z, 564) && matches(x + 1, z, 564) && !matches(x - 1, z, 564) && !matches(x + 2, z, 564))
        cot(feature("cradle", x + 0.5, z), 1, poppy);
      if (
        matches(x, z, 553) &&
        matches(x + 1, z, 554) &&
        matches(x, z + 1, 561) &&
        matches(x + 1, z + 1, 562)
      )
        cot(feature("cot", x + 0.5, z + 0.5), 2, jade);
      if (matches(x, z, 579) || (matches(x, z, 549) && day(x, z - 1, 541))) planter(feature("plant", x, z));
      if (solid(x, z) && cell(x, z).key === "Building/4") {
        const g = feature("terminal", x, z);
        box(g, pine, 0, 0.4, 0, 0.94, 0.8, 0.87);
        box(g, milk, 0, 1.1, -0.13, 0.84, 0.64, 0.5, 0.07);
        box(g, pool, 0, 1.12, 0.13, 0.67, 0.43, 0.04);
        box(g, flax, 0, 0.84, 0.29, 0.61, 0.07, 0.23);
      }
      if (matches(x, z, 524) && matches(x + 1, z, 525)) {
        const g = feature("window", x + 0.5, z);
        box(g, pool, 0, 1.6, 0.36, 1.73, 0.88, 0.06);
        for (const u of [-0.86, 0, 0.86]) box(g, milk, u, 1.6, 0.41, 0.07, 0.94, 0.07);
        box(g, flax, 0, 1.13, 0.42, 1.9, 0.08, 0.15);
      }
      // The opening itself stays empty. Frame a sunlit garden on the solid row behind it.
      if (
        day(x, z, 574) &&
        !cell(x, z).collision &&
        matches(x - 1, z, 573) &&
        matches(x + 1, z, 575) &&
        matches(x, z - 1, 566) &&
        matches(x - 1, z - 1, 565) &&
        matches(x + 1, z - 1, 567)
      ) {
        const g = feature("garden", x, z - 1);
        box(g, pool, 0, 1.03, 0.435, 2.38, 2.06, 0.07);
        oval(g, flax, 0.48, 1.62, 0.48, 0.24, 0.24, 0.015);
        for (const side of [-1, 1]) {
          oval(g, jade, side * 0.61, 0.49, 0.57, 0.49, side < 0 ? 0.84 : 0.63, 0.12);
          box(g, oak, side * 1.1, 0.93, 1, 0.18, 1.86, 0.32);
          for (let i = 0; i < 3; i++) box(g, flax, side * (0.62 + 0.32 * i), 0.45, 1, 0.22, 0.9, 0.14, 0.06);
          box(g, cane, side * 0.98, 0.57, 1.1, 0.94, 0.13, 0.09);
        }
        box(g, pine, 0, 2.03, 0.43, 2.59, 0.16, 0.13, 0.05);
      }
    }
  }
}
