import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { sculpt } from "../../brush/brush.mjs";

export const ink = 0x203451,
  jade = 0x168985,
  brass = 0xe49b42,
  gold = 0xffda76,
  ivory = 0xffedc2,
  clay = 0xad4b36,
  coral = 0xed6940,
  wood = 0x653537;
export const tau = Math.PI * 2;
export function noise(x, z) {
  const a = Math.sin(x * 123.3 + z * 47.57) * 45137.31;
  return a - Math.floor(a);
}

// Indexed sweeps share their edge normals. Use separate profiles for the
// sharp breaks between glazed tile, metal trim and the shadow under a lip.
export function craft(scene) {
  const pigments = new Map();
  const layers = [0, 1].map(() => ({ p: [], c: [], f: [] }));
  let layer = layers[0];
  function field(i) {
    layer = layers[i];
  }
  function point(x, y, z, color, gain = 1) {
    if (!pigments.has(color)) pigments.set(color, new Color(color));
    const { r, g, b } = pigments.get(color);
    layer.c.push(r * gain, g * gain, b * gain);
    return layer.p.push(x, y, z) / 3 - 1;
  }
  function tri(a, b, c) {
    layer.f.push(a, b, c);
  }
  function quad(a, b, c, d) {
    layer.f.push(a, b, c, a, c, d);
  }
  function join(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(a[i], b[i], b[j], a[j]);
    }
  }
  function cap(a) {
    for (let i = 2; i < a.length; i++) tri(a[0], a[i], a[i - 1]);
  }
  function oval(x, z, rx, rz, profile, n = 20, closed = true) {
    let last;
    for (const [y, s, c, dx = 0, dz = 0] of profile) {
      const row = Array.from({ length: n }, (_, i) => {
        const a = (tau * i) / n;
        return point(x + dx + rx * s * Math.cos(a), y, z + dz + rz * s * Math.sin(a), c);
      });
      if (last) join(last, row);
      last = row;
    }
    if (closed) cap(last);
  }
  function plate(x, y, z, w, h, d, c, cut = 0.08, low = c) {
    const a = w / 2,
      b = d / 2,
      r = Math.min(a * 0.86, b * 0.86, cut);
    const outline = r
      ? [
          [-a + r, -b],
          [a - r, -b],
          [a, -b + r],
          [a, b - r],
          [a - r, b],
          [-a + r, b],
          [-a, b - r],
          [-a, -b + r],
        ]
      : [
          [-a, -b],
          [a, -b],
          [a, b],
          [-a, b],
        ];
    const ring = (v, t, g) => outline.map(([u, k]) => point(x + u, v, z + k, t, g));
    if (h) join(ring(y, low, 0.7), ring(y + h, c, 1));
    cap(ring(y + h, c, 1));
  }
  // Rectangular spar in any direction. Prefer world up as the long face normal.
  function beam(a, b, w, c, h = w) {
    const [dx, dy, dz] = b.map((v, i) => v - a[i]),
      l = Math.hypot(dx, dz),
      m = Math.hypot(l, dy);
    const u = l ? dz / l : 1,
      v = l ? -dx / l : 0;
    const ring = ([x, y, z]) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([i, j]) =>
        point(
          x + (i * u * w) / 2 + (((j * v * dy) / m) * h) / 2,
          y + (((j * l) / m) * h) / 2,
          z + (i * v * w) / 2 - (((j * u * dy) / m) * h) / 2,
          c,
          j < 0 ? 0.58 : 1,
        ),
      );
    const left = ring(a),
      right = ring(b);
    join(right, left);
    cap(left);
    cap(right.reverse());
  }
  function badge(x, y, z, r, c) {
    for (const [s, t] of [
      [1, ink],
      [0.92, gold],
      [0.78, c],
      [0.36, ivory],
    ]) {
      z += 0.012;
      cap(
        Array.from({ length: 24 }, (_, i) =>
          point(x + r * s * Math.cos((i * tau) / 24), y - r * s * Math.sin((i * tau) / 24), z, t),
        ),
      );
    }
    for (let i = 0; i < 8; i++) {
      const p = (j, s) =>
        point(x + r * s * Math.sin((j * tau) / 8), y + r * s * Math.cos((j * tau) / 8), z + 0.005, gold);
      tri(p(i - 0.38, 0.39), p(i + 0.38, 0.39), p(i, 0.73));
    }
  }
  function finish() {
    layers.forEach(({ p, c, f }, material) => {
      if (!p.length) return;
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(p, 3));
      g.setAttribute("color", new Float32BufferAttribute(c, 3));
      g.setIndex(f);
      sculpt(scene, g, 0xffffff, 0, 0, 0, material);
    });
  }
  return { point, tri, quad, join, cap, field, oval, plate, beam, badge, finish };
}
