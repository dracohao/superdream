import { ink, jade, brass, gold, ivory, clay, coral, wood, tau, noise } from "./craft.mjs";

const sea = 0x245576,
  tile = 0x227484,
  sky = 0x87d7d5,
  wine = 0x852d37,
  sand = 0xd59256;
const { cos, sin, round } = Math;

export function facilities(west, art, garden) {
  const { plate, oval, beam, badge, point, quad } = art;
  const { flowers, spray, rock } = garden;
  const sides = [-1, 1];
  const reserved = new Set();
  function site(l, t, r, b) {
    for (let z = t; z <= b; z++) for (let x = l; x <= r; x++) reserved.add(z * 128 + x);
  }
  function post(x, z, y, h, r, c) {
    oval(
      x,
      z,
      r,
      r,
      [
        [y, 1.4, ink],
        [y + 0.11, 1.4, brass],
        [y + 0.16, 1, c],
        [y + h - 0.19, 0.87, c],
        [y + h - 0.16, 1.3, gold],
        [y + h - 0.09, 1.32, brass],
        [y + h, 1.54, ink],
      ],
      10,
    );
  }
  function lantern(x, y, z, r) {
    beam([x, y + r, z], [x, y + Math.max(0.51, 2 * r), z], 0.026, wood);
    oval(
      x,
      z,
      r,
      r,
      [
        [y - r * 1.48, 0.28, brass],
        [y - r * 1.18, 0.76, wood],
        [y - r, 0.7, coral],
        [y - 0.3 * r, 1, 0xff9947],
        [y + 0.61 * r, 0.93, 0xffdf78],
        [y + r, 0.66, coral],
        [y + r * 1.22, 0.8, wood],
      ],
      12,
    );
    beam([x, y - 1.4 * r, z], [x, y - 2.1 * r, z], r * 0.25, coral);
  }
  function entrance(x, z, c, scale = 1) {
    const w = 1.43 * scale,
      h = 1.62 * scale;
    plate(x, 0, z + 0.08, w + 0.6, 0.05, 0.8, 0xb38b67);
    plate(x, 0.05, z + 0.015, w + 0.35, 0.04, 0.62, ivory);
    plate(x, 0, z, w + 0.26, h + 0.17, 0.24, ink);
    for (const k of sides) {
      const a = x + k * w * 0.235;
      plate(a, 0.08, z + 0.13, w * 0.448, h - 0.09, 0.03, 0x23516a, 0, 0x123047);
      plate(a, 0.63, z + 0.158, w * 0.35, h - 0.76, 0.025, 0x357191, 0, 0x76c6c6);
      plate(a, 0.18, z + 0.16, w * 0.35, 0.31, 0.024, c, 0, ink);
      plate(x + k * 0.095, 0.42, z + 0.2, 0.045, 0.44, 0.065, gold);
      post(x + k * (w / 2 + 0.13), z + 0.12, 0, h + 0.12, 0.105, c);
      lantern(x + k * (w / 2 + 0.39), h - 0.47, z + 0.24, 0.128);
    }
    plate(x, h, z + 0.07, w + 0.79, 0.15, 0.65, c, 0.13, ink);
    plate(x, h + 0.15, z + 0.07, w + 0.87, 0.055, 0.69, gold);
    if (scale === 1) badge(x, h + 0.19, z + 0.43, 0.295, c);
  }
  function gallery(x, z, w, d, h, c, slots) {
    plate(x, 0, z - d / 2, w, h - 0.12, d, ivory, 0.23, 0xa4725b);
    plate(x, 0, z - d / 2, w + 0.12, 0.36, d + 0.14, c, 0.27, ink);
    plate(x, 0.36, z - d / 2, w + 0.18, 0.065, d + 0.19, ivory, 0.25);
    const step = (w - 0.42) / slots;
    for (let i = 0; i < slots; i++) {
      const u = x + (i - (slots - 1) / 2) * step;
      plate(u, 0.55, z + 0.04, step - 0.035, h - 0.87, 0.09, ink, 0, sea);
      plate(u, 0.63, z + 0.1, step - 0.14, h - 1.03, 0.043, 0x245074, 0, sky);
      plate(u, 0.55, z + 0.15, step - 0.08, 0.071, 0.21, ivory);
      plate(u, h - 0.67, z + 0.14, step, 0.047, 0.06, brass);
      plate(u, 0.63, z + 0.14, 0.045, h - 0.98, 0.06, c);
      post(u - step / 2, z + 0.14, 0, h, 0.086, c);
    }
    post(x + w / 2 - 0.21, z + 0.14, 0, h, 0.086, c);
    plate(x, h - 0.24, z - d / 2, w + 0.38, 0.24, d + 0.39, c, 0.32, ink);
    plate(x, h - 0.08, z - d / 2, w + 0.43, 0.066, d + 0.45, gold, 0.32);
  }

  // Concave hip roofs. Each tile course fans out towards the swept corners,
  // with a separate fascia, ridge tiles and gilt corner spines.
  function roof(x, y, z, w, d, h, c, flare = 0.22) {
    const nx = Math.ceil(w / 0.31),
      nz = Math.ceil(d / 0.31),
      rise = Math.ceil(h / 0.23);
    function at(side, t, a) {
      const u = w * 0.5 - Math.min(w * 0.44, d * 0.39) * t,
        v = d * (0.5 - 0.43 * t);
      const p = [a * u, y + h * (0.37 * t + 0.63 * t * t) + flare * a ** 6 * (1 - t), v];
      if (side % 2) {
        p[0] = u;
        p[2] = a * v;
      }
      if (side >= 2) p[2 - (side % 2) * 2] *= -1;
      return [p[0] + x, p[1], p[2] + z];
    }
    for (let side = 0; side < 4; side++) {
      const n = side % 2 ? nz : nx;
      for (let i = 0; i < n; i++) {
        const a = (i * 2) / n - 1,
          b = ((i + 1) * 2) / n - 1;
        const p = at(side, 0, a),
          q = at(side, 0, b);
        beam(p, q, 0.13, wood, 0.143);
        beam([p[0], p[1] + 0.071, p[2]], [q[0], q[1] + 0.071, q[2]], 0.144, gold, 0.046);
        let prev = p;
        const tint = 0.81 + noise(x + i, side + z) * 0.29;
        for (let j = 0; j < rise; j++) {
          const v = (s, k, dy, g) => {
            const [xx, yy, zz] = at(side, k / rise, s);
            return point(xx, yy + dy, zz, c, g * tint);
          };
          const row = [
            v(a, j, 0.07, 1.18),
            v(b, j, 0.07, 1.18),
            v(b, j + 1, 0.018, 0.64),
            v(a, j + 1, 0.018, 0.64),
          ];
          const lip = [v(a, j, 0.015, 0.44), v(b, j, 0.015, 0.44), row[1], row[0]];
          if (side === 1 || side === 2) {
            row.reverse();
            lip.reverse();
          }
          quad(...lip);
          quad(...row);
          const next = at(side, (j + 1) / rise, a);
          if (!i || (i % 2 === 0 && side === 0))
            beam(
              [prev[0], prev[1] + 0.09, prev[2]],
              [next[0], next[1] + 0.09, next[2]],
              i ? 0.045 : 0.115,
              i ? c : brass,
            );
          prev = next;
        }
      }
    }
    const l = at(0, 1, -1),
      r = at(0, 1, 1);
    plate(x, y + h - 0.035, z, r[0] - l[0] + 0.25, 0.16, d * 0.15 + 0.1, c, 0.07, ink);
    plate(x, y + h + 0.12, z, r[0] - l[0] + 0.37, 0.052, 0.14, gold);
    for (const u of [l[0], r[0]])
      oval(
        u,
        z,
        0.13,
        0.13,
        [
          [y + h, 0.9, wood],
          [y + h + 0.24, 1, gold],
          [y + h + 0.42, 0.16, brass],
        ],
        10,
      );
  }

  function lodge(door, z, x = door, w = 3, c = tile, d = 2.65) {
    site(Math.ceil(x - w / 2), z - Math.floor(d) + 1, Math.floor(x + w / 2), z);
    gallery(x, z + 0.09, w - 0.2, d, 2.05, c, round(w));
    roof(x, 2.05, z + 0.09 - d / 2, w + 0.32, d + 0.65, 0.84, c, 0.095);
    entrance(door, z + 0.24, c);
    if (w === 4) {
      // The paired information panels are registered to the two
      // counter tiles on the right of the Mart and Center doors.
      plate(door + 1.64, 0.55, z + 0.26, 1.23, 0.75, 0.13, ivory);
      plate(door + 1.64, 0.61, z + 0.34, 1.12, 0.63, 0.05, c);
      badge(door + 1.64, 0.93, z + 0.38, 0.26, c);
    }
    for (const k of sides) {
      const u = x + k * (w / 2 - 0.27);
      if (Math.abs(u - door) < 1.27) continue;
      oval(
        u,
        z + 0.32,
        0.24,
        0.23,
        [
          [0, 0.76, clay],
          [0.33, 1, coral],
          [0.38, 1.12, ivory],
        ],
        10,
      );
      flowers(u, 0.35, z + 0.32, 0.34);
    }
  }
  function cave(x, z) {
    site(x - 1, z - 1, x + 1, z);
    plate(x, 0, z, 1.65, 1.45, 0.43, 0x271f37);
    for (let i = 0; i <= 8; i++) {
      const a = (i * Math.PI) / 8;
      rock(x + 1.15 * cos(a), 1.29 * sin(a) - 0.12, z + 0.16, 0.5, 0.7);
      if (i % 2) spray(x + 1.15 * cos(a), 1.29 * sin(a) + 0.43, z, 0.4, 8);
    }
    for (const k of sides) rock(x + 1.13 * k, 0, z, 0.51, 1.06);
  }

  function arena() {
    site(33, 23, 45, 24);
    site(35, 26, 43, 29);
    gallery(39, 29.04, 8.66, 3.38, 2.32, clay, 8);
    roof(39, 2.32, 27.37, 9.61, 4.34, 1.38, 0x294967, 0.47);
    gallery(39, 28.26, 5.13, 2.61, 4.14, wine, 6);
    roof(39, 4.14, 26.8, 6.62, 3.72, 1.26, 0x365e80, 0.42);
    for (const k of sides) {
      for (let i = 1; i <= 3; i++) {
        post(39 + k * (i + 0.78), 29.36, 0, 2.36, 0.17, wine);
        lantern(39 + k * (i + 1.21), 1.65, 29.43, 0.19);
      }
      plate(39 + 3.68 * k, 0, 31, 4.58, 0.54, 0.68, clay, 0.12, wood);
      plate(39 + 3.68 * k, 0.54, 31, 4.71, 0.12, 0.84, sea);
      plate(39 + 3.68 * k, 0.66, 31, 4.36, 0.03, 0.62, 0x244838);
      for (let i = 0; i < 5; i++) {
        const u = 39 + k * (1.97 + i * 0.84);
        spray(u - 0.28, 0.68, 31, 0.46, 8);
        flowers(u, 0.69, 31, 0.44);
      }
    }
    site(33, 31, 45, 31);
    entrance(39, 29.39, wine, 1.24);
    badge(39, 2.37, 29.86, 0.41, clay);
    for (let i = 0; i < 5; i++)
      plate(39, 0, 29.81 + i * 0.26, 3 + i * 0.17, 0.105 - 0.017 * i, 0.28, ivory, 0.03, sand);
    for (const u of [35, 43]) {
      post(u, 38, 0, 1.6, 0.2, wine);
      lantern(u, 1.71, 38, 0.27);
      plate(u, 2.05, 38, 0.66, 0.14, 0.66, ink);
      oval(
        u,
        38,
        0.25,
        0.25,
        [
          [2.19, 1, brass],
          [2.34, 0.68, gold],
          [2.52, 0.1, brass],
        ],
        8,
      );
      site(u, 38, u, 38);
    }
  }
  function palace() {
    site(40, 51, 50, 54);
    site(44, 55, 46, 56);
    gallery(45, 54.39, 10.5, 4, 2.1, wood, 10);
    for (const k of sides) {
      roof(45 + 3.55 * k, 2.1, 53, 4.28, 4.72, 1.46, 0x309686, 0.47);
      post(45 + 4.89 * k, 54.34, 0, 2.32, 0.18, clay);
      for (let i = 0; i < 3; i++) lantern(45 + k * (2.35 + i * 0.92), 1.78, 54.71, 0.17);
    }
    gallery(45, 56, 3.13, 4.46, 2.35, clay, 4);
    for (let i = 0; i < 3; i++) {
      if (i) gallery(45, 55.3 - 0.48 * i, 4.51 - i, 3, 2.36 + 1.48 * i, clay, 4);
      roof(45, 2.36 + 1.48 * i, 53.6 - 0.31 * i, 6.45 - 1.3 * i, 5.89 - 1.39 * i, 1.12, jade, 0.43);
    }
    oval(
      45,
      53,
      0.27,
      0.27,
      [
        [6.49, 1, brass],
        [6.85, 0.5, gold],
        [7.03, 0.9, brass],
        [7.55, 0.04, gold],
      ],
      16,
    );
    entrance(45, 56.19, clay, 1.15);
  }

  // The Tower's long north footprint carries a stepped stack of continuous
  // curtain walls. The vertical buttresses frame the much smaller lobby.
  function tower() {
    site(8, 0, 24, 15);
    gallery(16, 13.34, 16.31, 9.7, 2.5, sea, 15);
    for (const x of [10.25, 21.75]) {
      oval(
        x,
        3.51,
        2.49,
        3.94,
        [
          [0, 1, ink],
          [1.56, 0.93, sky],
          [2.51, 0.93, ivory],
          [2.7, 1, sea],
          [3.12, 0.85, tile],
        ],
        24,
      );
    }
    for (let i = 0; i < 6; i++) {
      const y = 2.46 + i * 1.27,
        r = 7.39 - 0.63 * i;
      oval(
        16,
        8.25,
        r,
        r * 0.72,
        [
          [y, 1.01, ink],
          [y + 0.11, 1.03, sky],
          [y + 0.28, 1, ivory],
          [y + 0.32, 0.98, sea],
          [y + 0.47, 0.97, sky],
          [y + 1.18, 0.97, sea],
          [y + 1.25, 1, ink],
        ],
        48,
      );
      for (let j = 0; j <= 24; j++) {
        const a = (Math.PI * j) / 24;
        const u = 16 + 0.972 * r * cos(a),
          v = 8.25 + 0.701 * r * sin(a);
        beam([u, y + 0.39, v], [u, y + 1.16, v], 0.067, ink);
      }
    }
    for (const k of sides) {
      for (let i = 0; i < 4; i++) {
        const x = 16 + k * (2.66 + i * 1.52),
          h = 10 - i * 1.82;
        oval(
          x,
          11.74 - i * 0.13,
          0.71,
          1.85,
          [
            [0, 1, sea],
            [0.51, 1, sky],
            [h - 0.73, 0.7, ivory],
            [h, 0.63, sky],
            [h + 0.24, 0.56, sea],
          ],
          16,
        );
        plate(x, 0.12, 13.46 - i * 0.13, 0.24, h - 0.7, 0.36, ivory, 0.06, sea);
        for (let j = 0; j < 3; j++) {
          plate(x, 2.59 + ((h - 3) * j) / 3, 13.57 - i * 0.13, 0.34, 0.092, 0.24, brass);
        }
        oval(
          x,
          11.74 - i * 0.13,
          0.52,
          1.24,
          [
            [h + 0.2, 1, sea],
            [h + 0.29, 1, gold],
            [h + 0.45, 0.81, sky],
          ],
          16,
        );
      }
      post(16 + 1.47 * k, 14.18, 0, 2.77, 0.3, ivory);
    }
    oval(
      16,
      8.25,
      4.33,
      3.11,
      [
        [10, 1, sea],
        [10.27, 1, gold],
        [10.38, 0.85, ivory],
        [10.76, 0.75, sky],
        [11.13, 0.3, sea],
      ],
      48,
    );
    oval(
      16,
      8.25,
      0.6,
      0.6,
      [
        [10.9, 1, ink],
        [11.46, 0.8, gold],
        [13, 0.09, brass],
      ],
      16,
    );
    plate(16, 1.96, 13.94, 4.41, 0.82, 1.16, sea, 0.33, ink);
    badge(16, 2.8, 14.54, 0.75, sea);
    plate(16, 0, 13.77, 2.83, 2, 0.89, sea, 0.18, ink);
    entrance(16, 14.27, sea, 1.19);
  }

  function pyramid() {
    site(51, 8, 65, 14);
    site(54, 7, 62, 7);
    site(56, 6, 60, 6);
    for (let i = 0; i < 10; i++) {
      const y = 0.665 * i,
        w = 14.77 - 1.31 * i,
        d = 7.3 - 0.64 * i;
      plate(58, y, 10.81, w, 0.53, d, i % 3 === 0 ? 0xf6c369 : 0xe3a659, 0.18, 0x975334);
      plate(58, y + 0.53, 10.81, w + 0.12, 0.135, d + 0.11, ivory, 0.16, sand);
      const n = round(w / 0.98);
      for (let j = 0; j < n; j++) {
        const u = 58 + w * ((j + 0.5) / n - 0.5);
        plate(
          u,
          y + 0.026,
          10.81 + d / 2,
          w / n - 0.028,
          0.46,
          0.06,
          noise(i, j) > 0.41 ? 0xe9ab5e : 0xe0a055,
          0.015,
          0xb17644,
        );
      }
      for (const k of sides)
        plate(58 + k * (w * 0.5 - 0.49), y + 0.02, 10.83 + d / 2, 0.59, 0.49, 0.11, tile);
    }
    for (let i = 0; i < 9; i++) {
      const y = 0.665 * (i + 1),
        w = 14.77 - 1.31 * i,
        d = 7.3 - 0.64 * i;
      for (const k of sides) plate(58 + k * (w * 0.5 - 0.29), y, 10.81, 0.16, 0.026, d - 0.09, sand);
    }
    for (let i = 0; i < 16; i++)
      plate(58, 2 + i * 0.29, 13.79 - 0.139 * i, 3.1 - 0.074 * i, 0.31, 0.48, 0xffda85, 0.04, sand);
    for (const k of sides) {
      beam([58 + 1.66 * k, 2, 14.04], [58 + k, 6.78, 11.49], 0.3, brass);
      post(58 + k * 1.53, 14.17, 0, 2.24, 0.34, tile);
      for (let j = 0; j < 3; j++) {
        const z = 16.54 + j * 4;
        oval(
          58 + k * 1.5,
          z,
          0.72,
          0.72,
          [
            [0, 1, clay],
            [0.22, 1, ivory],
            [0.33, 0.76, sand],
            [1.55, 0.54, 0xecba67],
            [1.71, 0.56, tile],
            [1.82, 0.65, gold],
            [2.37, 0.03, sand],
          ],
          4,
        );
        const u = 58 + k * 1.5;
        oval(
          u,
          z,
          0.69,
          0.69,
          [
            [0.26, 1, brass],
            [0.34, 1, ink],
            [0.41, 0.89, tile],
          ],
          4,
        );
        badge(u, 1, z + 0.48, 0.21, tile);
        site(k < 0 ? 56 : 59, 16 + j * 4, k < 0 ? 57 : 60, 17 + j * 4);
      }
    }
    plate(58, 6.45, 11.68, 2.48, 0.37, 0.54, tile);
    for (const k of sides)
      for (let i = 0; i < 6; i++) {
        const x = 58 + k * (6.87 - 0.655 * i),
          y = i * 0.665,
          z = 14.57 - i * 0.32;
        badge(x, y + 0.26, z, 0.173, tile);
      }
    plate(58, 1.95, 14.32, 3.9, 0.34, 0.64, tile, 0.1, ink);
    entrance(58, 14.44, tile, 1.17);
    badge(58, 6.74, 12.02, 0.49, tile);
  }

  function dome() {
    site(13, 9, 25, 16);
    site(15, 7, 23, 8);
    site(18, 6, 20, 6);
    site(18, 17, 20, 17);
    gallery(19, 16.27, 12.62, 6, 2.16, wine, 12);
    const shell = [
      [2.08, 1, ink],
      [2.27, 1.02, brass],
      [2.55, 1.02, ivory],
      [2.68, 1, wine],
      [3.46, 0.98, coral],
      [4.17, 0.9, 0xf88045],
      [4.99, 0.74, coral],
      [5.53, 0.56, 0xff954f],
      [5.91, 0.35, coral],
      [6, 0.24, ink],
      [6.2, 0.23, gold],
      [6.32, 0.19, sky],
      [6.47, 0.07, sea],
    ];
    oval(19, 12.15, 6.37, 4.61, shell, 64);
    for (let i = 0; i < 24; i++) {
      const a = (i * tau) / 24;
      const at = ([y, s]) => [19 + 6.4 * cos(a) * s, y + 0.035, 12.15 + 4.64 * sin(a) * s];
      for (let j = 4; j < 10; j++)
        beam(at(shell[j - 1]), at(shell[j]), i % 3 ? 0.066 : 0.155, i % 3 ? brass : ivory);
    }
    for (const k of sides) {
      for (let i = 0; i < 3; i++) post(19 + k * (2.25 + i * 1.5), 16.61, 0, 2.55, 0.23, wine);
    }
    gallery(19, 17.03, 3.06, 1.39, 2.54, clay, 3);
    entrance(19, 17.28, clay, 1.25);
    badge(19, 2.84, 17.43, 0.59, wine);
  }

  function factory() {
    site(4, 32, 18, 37);
    site(5, 31, 17, 31);
    site(9, 30, 13, 30);
    site(10, 38, 12, 38);
    gallery(11, 37.13, 12.52, 5.43, 2.46, sea, 14);
    for (const k of sides) {
      for (let i = 0; i < 3; i++) {
        const x = 11 + k * (2.86 + 1.63 * i),
          z = 33.43 + (i % 2) * 1.17,
          h = 4.45 - i * 0.53;
        oval(
          x,
          z,
          0.86,
          1.64,
          [
            [2.4, 1, ink],
            [h - 0.61, 0.92, sky],
            [h - 0.46, 1, sea],
            [h - 0.31, 1, gold],
            [h, 0.87, tile],
            [h + 0.04, 0.64, ink],
          ],
          20,
        );
        for (let j = -2; j <= 2; j++) plate(x, h + 0.04, z + j * 0.29, 0.82, 0.056, 0.08, sky);
        beam([x, h - 0.7, z], [x, h - 0.7, 37.51], 0.31, brass);
        beam([x, h - 0.7, 37.51], [x, 0.24, 37.51], 0.31, brass);
        for (let j = 0; j < 3; j++) plate(x, 0.55 + j, 37.51, 0.44, 0.16, 0.46, ink);
      }
      const x = 11 + 1.61 * k;
      oval(
        x,
        32.21,
        0.63,
        0.71,
        [
          [2, 1, sea],
          [5.3, 0.77, sky],
          [5.68, 0.79, coral],
          [6, 0.83, ivory],
          [6.32, 0.8, coral],
          [6.45, 0.95, ink],
          [6.55, 0.72, sea],
        ],
        20,
      );
    }
    gallery(11, 38.14, 3.12, 4, 3.41, sea, 4);
    plate(11, 3.41, 36.03, 2.89, 0.11, 3.81, brass, 0.21);
    plate(11, 3.52, 36.03, 2.71, 0.09, 3.64, ink, 0.2);
    for (let i = 0; i < 8; i++) {
      const z = 34.61 + i * 0.395;
      plate(11, 3.61, z, 2.43, 0.046, 0.32, tile, 0.06, sea);
      plate(11, 3.655, z, 2.31, 0.032, 0.074, sky);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      beam(
        [11 + 0.8 * sin(a), 2.97 + 0.8 * cos(a), 38.37],
        [11 + 1.04 * sin(a), 2.97 + 1.04 * cos(a), 38.37],
        0.25,
        brass,
      );
    }
    badge(11, 2.97, 38.46, 0.88, sea);
    entrance(11, 38.34, sea, 1.13);
  }

  function pike() {
    site(40, 22, 44, 26);
    site(41, 21, 43, 28);
    // A coiled purple ceramic serpent. The brow and jaws are swept
    // separately so the actual warp stays in the shadow between the fangs.
    const violet = 0x493564,
      plum = 0x755393;
    for (let i = 0; i < 4; i++) {
      const x = 42 + 0.37 * sin(1.6 * i),
        z = 22 + i * 0.72;
      oval(
        x,
        z,
        1.62 + 0.14 * i,
        1.35,
        [
          [0, 0.79, ink],
          [0.74, 1, violet],
          [1.28, 1, plum],
          [1.39, 1, gold],
          [1.54, 1, violet],
          [2.43 + i * 0.34, 0.81, plum],
          [2.81 + i * 0.32, 0.42, violet],
        ],
        28,
      );
    }
    plate(42, 0, 26.34, 3.11, 2.55, 0.83, 0x341d41, 0.21);
    oval(
      42,
      25.86,
      2.39,
      1.91,
      [
        [2.22, 0.75, wine],
        [2.37, 1, coral],
        [2.57, 1, violet],
        [3.35, 0.98, plum],
        [3.94, 0.88, violet],
        [4.49, 0.55, plum],
        [4.59, 0.29, violet],
      ],
      36,
    );
    for (const k of sides) {
      const u = 42 + k * 1.33;
      oval(
        u,
        27.12,
        0.31,
        0.29,
        [
          [0.65, 0.05, ivory, -0.19 * k, 0.27],
          [1.61, 0.68, ivory, 0, 0.2],
          [2.56, 1, 0xffdb92],
        ],
        14,
      );
      oval(
        42 + k * 1.68,
        26.04,
        0.5,
        0.59,
        [
          [0, 0.84, wine],
          [0.22, 1, coral],
          [0.49, 0.87, gold],
          [2.43, 0.76, violet],
        ],
        14,
      );
      beam([42 + k * 0.52, 3.16, 27.67], [42 + k * 1.81, 3.74, 27.07], 0.45, gold);
      beam([42 + k * 0.92, 3.27, 27.85], [42 + k * 1.25, 3.41, 27.68], 0.25, wine);
      beam([42 + k * 0.06, 4.65, 26.14], [42 + k * 0.87, 4.38, 26.97], 0.145, brass);
      beam([42 + k * 0.87, 4.38, 26.97], [42 + k * 0.06, 3.89, 27.64], 0.145, brass);
      beam([42 + k * 0.02, 4.58, 26.34], [42 + k * 0.39, 4.26, 27.11], 0.17, coral);
      oval(
        42 + k * 1.38,
        25.63,
        0.36,
        0.48,
        [
          [3.88, 1, violet],
          [4.7, 0.74, coral, k * 0.45, -0.61],
          [5.35, 0.06, coral, k * 0.78, -1.56],
        ],
        14,
      );
    }
    entrance(42, 27, wine);
    plate(42, 0.013, 28, 1.12, 0.028, 1.72, wine, 0.18);
  }

  function reception() {
    site(23, 62, 29, 65);
    gallery(26, 65.05, 6.62, 3.39, 2.43, tile, 6);
    roof(26, 2.43, 63.39, 7.31, 4.46, 1.31, jade);
    for (const x of [23.51, 28.49]) {
      oval(
        x,
        64.59,
        0.79,
        0.92,
        [
          [0, 1, sea],
          [0.45, 1, ivory],
          [2.5, 0.88, tile],
          [2.7, 1, brass],
          [3, 0.88, ivory],
          [3.98, 0.13, jade],
          [4.26, 0.09, gold],
        ],
        20,
      );
    }
    entrance(26, 65.31, tile, 1.22);
    badge(26, 2.42, 65.77, 0.44, jade);
    for (const x of [23.51, 28.49]) {
      for (let i = 0; i < 10; i++) {
        const a = (i * tau) / 10;
        beam(
          [x + 0.704 * cos(a), 3, 64.59 + 0.83 * sin(a)],
          [x + 0.13 * cos(a), 3.98, 64.59 + 0.15 * sin(a)],
          0.053,
          brass,
        );
      }
      oval(
        x,
        64.59,
        0.73,
        0.91,
        [
          [3, 0.99, tile],
          [3.09, 1, gold],
          [3.16, 0.96, jade],
        ],
        20,
      );
    }
    // Reverse approach looks towards the rear of the gate from above.
    plate(26, 0.01, 61, 2.55, 0.06, 1.17, brass);
    plate(26, 0.07, 61, 2.23, 0.02, 1.03, tile);
    for (const z of [50, 55, 60]) {
      const y = z === 50 ? 3.42 : z === 55 ? 2.86 : 2.64;
      for (const k of sides) {
        post(26 + k * 2, z, 0, y, 0.24, tile);
        site(26 + k * 2, z, 26 + k * 2, z);
        beam([26 + k * 2, y - 0.91, z], [26 + k * 1.02, y, z], 0.17, brass);
        lantern(26 + k * 1.67, y - 0.72, z, 0.18);
      }
      plate(26, y - 0.04, z, 4.78, 0.26, 0.42, sea, 0.09, ink);
      plate(26, y + 0.22, z, 4.95, 0.083, 0.54, gold);
      roof(26, y + 0.24, z, 5.37, 1.04, 0.32, jade, 0.19);
      badge(26, y + 0.2, z + 0.57, 0.37, tile);
    }
  }

  if (west) {
    dome();
    factory();
    pike();
    reception();
    cave(39, 55);
    lodge(44, 5, 44, 3, jade);
    lodge(5, 20);
    lodge(45, 44, 46.5, 6, 0x387e89);
    lodge(53, 44, 53, 3, 0xd76a3e);
    lodge(51, 51, 51.5, 4, 0x297dc3, 3.12);
  } else {
    arena();
    palace();
    tower();
    pyramid();
    cave(28, 7);
    lodge(35, 12, 35, 7, 0x395684, 3.29);
    badge(35, 2.58, 12.76, 0.44, clay);
    lodge(10, 28, 10, 7, 0xc65d36);
    lodge(4, 44);
    lodge(5, 8);
    lodge(65, 31);
    lodge(14, 51, 14, 3, clay);
    lodge(22, 51, 23.5, 6);
    lodge(21, 45, 22, 9, 0x3c7490);
    lodge(3, 51, 3.5, 4, 0xd94237, 3.12);
  }
  return reserved;
}
