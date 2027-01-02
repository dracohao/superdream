import { noise, tau, ivory, gold } from "./craft.mjs";

export function garden({ point: vertex, tri, quad, join, cap, beam }) {
  // Ease lower leaves and rock shoulders back into the planting strip
  // beside a walkable square. Higher branches can shade the path.
  let border;
  function bounds(x, z, open) {
    border = open ? { x, z, open } : null;
  }
  function point(x, y, z, c, g) {
    if (border && y < 1.88) {
      const room = 0.65 + 0.27 * Math.max(0, y - 1.26);
      function edge(v, a, b) {
        if (v > 0.43 && a) return 0.43 + (room - 0.43) * Math.tanh((v - 0.43) / (room - 0.43));
        if (v < -0.43 && b) return -0.43 - (room - 0.43) * Math.tanh((-v - 0.43) / (room - 0.43));
        return v;
      }
      const { open } = border;
      x = border.x + edge(x - border.x, open[0], open[1]);
      z = border.z + edge(z - border.z, open[2], open[3]);
    }
    return vertex(x, y, z, c, g);
  }
  const { sin, cos } = Math;
  // Fluted sprays. The spine gets afternoon light, while both edges turn
  // down towards the cooler leaf below it.
  function spray(x, y, z, size, n, bright = false) {
    const spin = noise(x, z) * tau;
    for (let i = 0; i < n; i++) {
      const a = spin + i * 2.4,
        t = noise(x + i, z - y),
        u = sin(a),
        v = cos(a);
      const r = size * (0.54 + 0.55 * t),
        w = size * (0.12 + 0.1 * t),
        h = size * (1.03 - 0.57 * t);
      const p = (s, k, b, c) => point(x + r * s * u + w * k * v, y + h * b, z + r * s * v - w * k * u, c);
      const base = p(0, 0, 0, 0x164941),
        tip = p(1, 0, 1 - t * 0.56, bright ? 0xc5da58 : 0x80b943);
      const l = p(0.52, -1, 0.72, bright ? 0x7bb733 : 0x368147),
        d = p(0.47, 0, 0.96, bright ? 0x9ec845 : 0x61a840);
      const m = p(0.52, 1, 0.77, bright ? 0x529b35 : 0x236548);
      quad(base, l, tip, d);
      quad(base, d, tip, m);
    }
  }
  function bloom(x, y, z, r, c) {
    const mid = point(x, y, z, 0xec8b26);
    const start = noise(x, z);
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5 + start;
      const p = (k, s, h, t) => point(x + cos(a + k) * s * r, y + h * r, z + sin(a + k) * s * r, t);
      const b = p(-0.54, 0.86, 0.35, c),
        d = p(0, 1, 0.45, c),
        e = p(0.54, 0.86, 0.37, c);
      quad(mid, e, d, b);
      tri(mid, p(0.56, 0.38, 0.51, gold), p(-0.56, 0.38, 0.51, ivory));
    }
  }
  function flowers(x, y, z, s) {
    spray(x, y, z, s, 9, true);
    const c = [0xff7247, 0xffae36, 0xfff5d4, 0xff91a0][Math.floor(noise(z, x) * 4)];
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        r = s * noise(z + i, x) * 0.7;
      bloom(x + r * cos(a), y + s * 0.79 - r * 0.36, z + r * sin(a), s * 0.266, i === 0 ? ivory : c);
    }
  }
  function crown(x, y, z, r, sun) {
    let last;
    const phase = noise(x, y + z) * tau;
    for (const [v, s, c] of [
      [-0.68, 0.48, 0x0c4342],
      [-0.31, 0.96, 0x126044],
      [0.22, 0.94, 0x318444],
      [0.6, 0.57, sun ? 0x77ab33 : 0x438f39],
      [0.74, 0.21, sun ? 0x95be3e : 0x5ca041],
    ]) {
      const ring = Array.from({ length: 11 }, (_, i) => {
        const a = (i * tau) / 11 + phase + v * 0.33,
          b = (0.75 + 0.28 * noise(i + v, z)) * s * r;
        return point(
          x + b * cos(a),
          y + r * (v + 0.09 * noise(x + i, z)),
          z + b * sin(a),
          c,
          0.8 + 0.45 * noise(i + x, v),
        );
      });
      if (last) join(last, ring);
      last = ring;
    }
    cap(last);
    // Broken leafy contour across the shade boundary and skyline.
    for (let i = 0; i < 87; i++) {
      const a = i * 2.4,
        b = noise(i + x, z) * 2.17 - 0.54,
        l = r * (0.8 + noise(i, z) * 0.21) * cos(b);
      const u = x + l * cos(a),
        v = z + l * sin(a),
        h = y + r * 0.89 * sin(b);
      const light = sin(phase + 3 * a) + cos(i * 2.1);
      const c =
        b < 0
          ? 0x176144
          : b < 0.54
            ? light > 0
              ? 0x398638
              : 0x21724a
            : sun
              ? light > 0.4
                ? 0x95bf45
                : 0x62a739
              : light > 0.3
                ? 0x55a43f
                : 0x368745;
      const p = (k, d, e, g) =>
        point(u + r * (k * sin(a) + d * cos(a)), h + r * e, v + r * (-k * cos(a) + d * sin(a)), c, g);
      quad(
        p(0, -0.19, -0.11, 0.48),
        p(-0.13, 0, 0.02, 0.67),
        p(0.04, 0.2, 0.095, 1.26),
        p(0.13, 0, 0.09, 0.86),
      );
    }
  }
  function tree(x, z, s) {
    const lean = 0.32 * noise(x, z) - 0.16;
    beam([x, 0, z], [x + lean, 1.48 * s, z], 0.185 * s, 0x744537);
    for (const i of [-1, 1]) {
      beam([x + lean * 0.5, 0.7 * s, z], [x + i * 0.42 * s, 1.31 * s, z], 0.085 * s, 0x643a32);
      crown(x + i * 0.38 * s, 1.36 * s, z + i * 0.16, s * (0.51 + 0.2 * noise(z, x + i)), false);
    }
    crown(x + lean, 1.91 * s, z - 0.06, 0.79 * s, true);
    spray(x, 0.01, z, 0.56, 10);
  }
  function rock(x, y, z, r, h, wet = false) {
    let last;
    const phase = tau * noise(z, x);
    for (const [v, s, c] of [
      [0, 0.92, wet ? 0x1b5461 : 0x57475a],
      [0.32, 1, wet ? 0x3e6d75 : 0x976951],
      [0.8, 0.81, wet ? 0x647f82 : 0xa07558],
      [1, 0.54, wet ? 0x99b7a4 : 0xc2986a],
    ]) {
      const row = Array.from({ length: 8 }, (_, i) => {
        const a = phase + (tau * i) / 8,
          k = r * s * (0.8 + 0.33 * noise(x + i, z));
        return point(
          x + cos(a) * k + v * r * 0.14,
          y + h * (v - 0.14 * noise(i, z)),
          z + sin(a) * k * 0.88,
          c,
        );
      });
      if (last) join(last, row);
      last = row;
    }
    cap(last);
  }
  function turf(x, z, dense) {
    const count = dense ? 34 : 26;
    for (let i = 0; i < count; i++) {
      const u = x + noise(x + i, z) - 0.5,
        v = z + noise(z - i, x) - 0.5;
      const s = (0.057 + 0.112 * noise(i + v, u)) * (dense ? 1.55 : 1);
      const c = sin(u * 4 + v) + cos(v * 8) > 0 ? 0xaccc4a : 0x87ba3e;
      const drift = sin(u * 3 + v * 4) * 0.32;
      const root = point(u - s * 0.32, 0.003, v, 0x326d3a);
      tri(root, point(u + s * 0.42, 0.003, v, 0x609735), point(u + s * (0.46 + drift), s, v - 0.05, c));
      tri(
        root,
        point(u + s * 0.27, 0.003, v + 0.04, 0x59953b),
        point(u + s * (drift - 0.21), 0.74 * s, v, c),
      );
    }
  }
  return { spray, flowers, tree, rock, turf, crown, bounds };
}
