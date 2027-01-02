import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { sculpt } from "../../brush/brush.mjs";

// Indexed strips. Each column runs from bottom to top along the wall, or from
// near to far across a board. The field writer shares indices per local cell.
export function strip(scene, pairs, material = 0) {
  const pos = [],
    rgb = [],
    index = [];
  const stride = pairs[0].length;
  for (const pair of pairs) {
    const n = pos.length / 3;
    for (const [x, y, z, c] of pair) {
      pos.push(x, y, z);
      rgb.push(...new Color(c).toArray());
    }
    if (n)
      for (let i = n; i < n + stride - 1; i++)
        index.push(i - stride, i, i + 1, i - stride, i + 1, i - stride + 1);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
  g.setIndex(index);
  return sculpt(scene, g, 0xffffff, 0, 0, 0, material);
}

// A shallow segmental arch over a continuous horizon. The last fold of
// each linen panel tucks in at the spring line and spills onto the sill.
export function bay(scene, x, z, width) {
  const r = width / 2,
    face = z + 0.315;
  const arch = (t) => 2.2 - 0.29 * t * t;
  const band = (near, far, a, b, depth) =>
    strip(
      scene,
      Array.from({ length: 17 }, (_, i) => {
        const t = i / 8 - 1,
          u = x + t * r;
        return [
          [u, near(t), face + depth, a],
          [u, far(t), face + depth, b],
        ];
      }),
    );
  band(
    () => 0.54,
    (t) => arch(t) + 0.105,
    0x976549,
    0x815741,
    0,
  );
  band(
    () => 0.59,
    (t) => arch(t) + 0.055,
    0xe8c08a,
    0xffdfae,
    0.012,
  );
  band(() => 0.63, arch, 0x568f91, 0xa5d5db, 0.021);
  band(
    () => 1.29,
    (t) => arch(t) - 0.045,
    0xffefd0,
    0x8eccdf,
    0.025,
  );
  band(
    () => 1.27,
    (t) => 1.3 + 0.145 * Math.exp(-20 * (t + 0.56) ** 2) + 0.055 * Math.sin(6 * t) ** 2,
    0x99c8bc,
    0x72a9a7,
    0.029,
  );
  strip(
    scene,
    [x - r, x + r].map((u) => [
      [u, 0.64, face + 0.033, 0x51a6a4],
      [u, 1.275, face + 0.033, 0xb1e0d5],
    ]),
  );
  if (width < 1) return;
  for (const sign of [-1, 1]) {
    const u = x + sign * r * 0.35;
    strip(
      scene,
      [u - 0.022, u + 0.022].map((v) => [
        [v, 0.6, face + 0.044, 0xedd1a6],
        [v, arch(0.35), face + 0.044, 0xffefd5],
      ]),
    );
    const fold = (i, h, f) => {
      const t = i / 6,
        k = Math.cos(t * 3 * Math.PI);
      return [
        x + sign * (r + 0.042 - t * f),
        h,
        face + 0.093 + 0.035 * k,
        new Color(0x366966).lerp(new Color(0x80b9a8), 0.45 + 0.35 * k + 0.1 * t),
      ];
    };
    const rows = [
      [0.56, 0.24],
      [1.05, 0.17],
      [1.43, 0.235],
      [1.98, Math.min(0.46, r * 0.49)],
    ];
    for (let j = 1; j < rows.length; j++) {
      const pairs = Array.from({ length: 7 }, (_, i) => [fold(i, ...rows[j - 1]), fold(i, ...rows[j])]);
      strip(scene, sign > 0 ? pairs.reverse() : pairs);
    }
  }
}

export function oak(scene, width, height, lights, cells) {
  const bell = (t) => Math.exp(-t * t);
  function tone(x, z) {
    let sky = 0,
      sun = 0;
    for (const bay of lights) {
      const v = bay.entry ? bay.z - z : z - bay.z;
      const u = x - bay.x + (bay.entry ? 0.31 : 0.68) * v;
      if (v < 0) continue;
      if (!bay.entry) sky = Math.max(sky, bell((x - bay.x) / 2.4) * bell(v / 2));
      sun = Math.max(sun, bell((u / (bay.width * 0.54 + 0.24)) ** 2) * bell((v - 2) / 3.6));
    }
    let distance = Math.min(1, x + 0.5, width - 0.5 - x, height - 0.5 - z);
    for (let j = Math.max(0, Math.ceil(z - 1.5)); j <= Math.min(height - 1, z + 1.5); j++)
      for (let i = Math.max(0, Math.ceil(x - 1.5)); i <= Math.min(width - 1, x + 1.5); i++)
        if (cells[j * width + i].collision)
          distance = Math.min(
            distance,
            Math.hypot(Math.max(0, Math.abs(x - i) - 0.5), Math.max(0, Math.abs(z - j) - 0.5)),
          );
    const wash = bell((x - width * 0.56) / (width * 0.34)) * bell((z - height * 0.58) / (height * 0.49));
    return new Color(0xbd906d)
      .lerp(new Color(0xeec18b), wash)
      .lerp(new Color(0xc7c9ac), sky * 0.65)
      .lerp(new Color(0xffe3a7), sun * 0.76)
      .lerp(new Color(0x65564c), 0.62 * bell(distance / 0.48));
  }

  const rows = Math.round(height / 0.78);
  for (let j = 0; j < rows; j++) {
    const back = (j * height) / rows - 0.5,
      front = ((j + 1) * height) / rows - 0.5;
    let a = -0.5;
    while (a < width - 0.5) {
      let b = a + (a === -0.5 ? 1.65 + ((j * 2.13) % 4) : 4.9);
      if (b > width - 1.3) b = width - 0.5;
      const tint = 1 + 0.045 * Math.sin(j * 3.75 + a);
      const points = [a, a + 0.024];
      for (let x = a + 0.35; x < b - 0.1; x += 0.49) points.push(x);
      points.push(b - 0.024, b);
      const section = (z, k) =>
        points.map((x, i) => [
          x,
          0,
          z,
          tone(x, z).multiplyScalar(tint * k * (i === 0 || i === points.length - 1 ? 0.79 : 1)),
        ]);
      const edge = section(front, 0.74),
        lip = section(front - 0.027, 1.025),
        end = section(back, 0.96);
      strip(
        scene,
        edge.map((v, i) => [v, lip[i], end[i]]),
        1,
      );
      a = b;
    }
  }
}
