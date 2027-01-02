import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { sculpt } from "../../brush/brush.mjs";

export function grain(x, z) {
  const n = Math.sin(73.13 * x + 97.7 * z + 3.2) * 43758.54;
  return n - Math.floor(n);
}
const pigments = new Map();
export function tint(c, k = 1, b = c, m = 0) {
  if (typeof c === "number") {
    if (!pigments.has(c)) pigments.set(c, new Color(c));
    c = pigments.get(c);
  }
  return c
    .clone()
    .lerp(typeof b === "number" ? new Color(b) : b, m)
    .multiplyScalar(k);
}

// Index within the same five-tile neighbourhood as the native archive.
// Local frames let the wind cuts and inlays follow a tilted piece of stone.
export function relief(scene) {
  const patches = new Map();
  let p, transform;
  function frame(x, z, y = 0, angle = 0, field = 0, slope = 0) {
    const key = [Math.floor((x + 0.5) / 5), Math.floor((z + 0.5) / 5), field].join();
    if (!patches.has(key)) patches.set(key, { xyz: [], rgb: [], idx: [], field });
    p = patches.get(key);
    const c = Math.cos(angle),
      s = Math.sin(angle);
    transform = (u, h, v) => [x + c * u - s * v, y + h + u * slope, z + s * u + c * v];
  }
  function facade(x, z, y) {
    frame(x, z, y);
    transform = (u, h, v) => [x + u, y - v, z + h];
  }
  function point(u, h, v, color, k = 1) {
    const c = typeof color === "number" ? tint(color) : color;
    p.rgb.push(c.r * k, c.g * k, c.b * k);
    return p.xyz.push(...transform(u, h, v)) / 3 - 1;
  }
  function tri(a, b, c) {
    p.idx.push(a, b, c);
  }
  function quad(a, b, c, d) {
    tri(a, b, c);
    tri(a, c, d);
  }
  function finish() {
    for (const { xyz, rgb, idx, field } of patches.values()) {
      if (!idx.length) continue;
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(xyz, 3));
      g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
      g.setIndex(idx);
      sculpt(scene, g, 0xffffff, 0, 0, 0, field);
    }
  }
  // Clockwise in plan, bottom to top. Break the normal at a flat table.
  function carve(x, z, rim, levels, cap = true) {
    let last;
    for (const [h, r, c, k = 1] of levels) {
      const row = rim.map(([u, v, loss = 0], i) =>
        point(x + u * r, h - loss * Math.max(0, h), z + v * r, c, k * (1 + 0.06 * Math.sin(i * 32 + u))),
      );
      if (last)
        row.forEach((a, i) => {
          const j = (i + 1) % row.length;
          quad(last[i], last[j], row[j], a);
        });
      last = row;
    }
    if (!cap) return;
    const [h, r, c, k = 1] = levels.at(-1);
    const center = point(x, h, z, c, k);
    const top = rim.map(([u, v, loss = 0]) =>
      point(x + u * r, h - loss * Math.max(0, h), z + v * r, c, k * (1 - loss * 0.7)),
    );
    top.forEach((a, i) => tri(a, top[(i + 1) % top.length], center));
  }
  function oval(x, z, w, d, levels, n = 12, rough = 0) {
    carve(
      x,
      z,
      Array.from({ length: n }, (_, i) => {
        const a = (-i * Math.PI * 2) / n,
          r = 1 - rough * grain(i + x, z);
        return [w * r * Math.cos(a), d * r * Math.sin(a)];
      }),
      levels,
    );
  }
  function band(path) {
    let last;
    for (const row of path) {
      const ids = row.map((v) => point(...v));
      if (last) for (let i = 1; i < ids.length; i++) quad(last[i - 1], ids[i - 1], ids[i], last[i]);
      last = ids;
    }
  }
  function ring(x, z, a, b, profile, n = 48) {
    band(
      Array.from({ length: n + 1 }, (_, i) => {
        const t = a + ((b - a) * i) / n;
        return profile.map(([r, y, c, k]) => [x + r * Math.cos(t), y, z + r * Math.sin(t), c, k]);
      }),
    );
  }
  return { frame, facade, point, tri, quad, finish, carve, oval, band, ring };
}

const tau = Math.PI * 2,
  teal = 0x446562,
  deep = 0x493038,
  gold = 0xeab166,
  ivory = 0xffda94;
function rim(w, d, r) {
  const a = w / 2,
    b = d / 2,
    t = (r - 0.5) * a,
    loss = r > 0.64 ? 0.38 : 0.08;
  return [
    [-a, -b * 0.74],
    [-a, b * 0.6, 0.09 * r],
    [-a * (0.56 + 0.38 * r), b * 0.96, 0.31 * r],
    [t - a * 0.17, b],
    [t, b * 0.83, loss],
    [t + a * 0.09, b * 0.98, 0.03],
    [a * 0.77, b * 0.95],
    [a, b * (0.31 + r * 0.48), 0.28 * (1 - r)],
    [a * 0.98, -b * 0.8],
    [a * 0.86, -b],
    [-a * 0.71, -b * 0.98, 0.12 * r],
  ];
}

// The split wings are shallow stone feathers seated in an oxidised bed.
export function sun(m, x, z, y, size) {
  const s = size;
  for (const sign of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const length = s * (1.86 - i * 0.29);
      m.band(
        Array.from({ length: 9 }, (_, j) => {
          const t = j / 8,
            u = x + sign * (0.26 * s + length * t);
          const v = z + s * ((i - 1.5) * 0.19 - 0.34 * t * t + 0.12 * Math.sin(t * 3));
          const d = s * (0.13 - 0.115 * t ** 4) * sign;
          return [
            [u, y, v + d, deep],
            [u, y + 0.043, v + d * 0.6, teal],
            [u, y + 0.058, v, i === 0 ? ivory : 0x7ba298],
            [u, y + 0.037, v - d * 0.6, i === 0 ? gold : teal],
            [u, y, v - d, deep],
          ];
        }),
      );
    }
  m.oval(
    x,
    z,
    0.61 * s,
    0.61 * s,
    [
      [y, 1, deep],
      [y + 0.07, 0.94, gold],
      [y + 0.1, 0.84, ivory],
    ],
    20,
  );
  m.oval(
    x,
    z,
    0.45 * s,
    0.45 * s,
    [
      [y + 0.1, 1, deep],
      [y + 0.118, 0.86, teal],
    ],
    20,
  );
  m.oval(
    x,
    z,
    0.31 * s,
    0.31 * s,
    [
      [y + 0.12, 1, 0xaa5734],
      [y + 0.16, 0.83, gold],
      [y + 0.2, 0.58, ivory],
    ],
    16,
  );
}

export function ruins(m, x, z, length, vertical, low, back, braced, seed) {
  const angle = vertical ? Math.PI / 2 : 0;
  const local = (u, h = 0, tilt = 0) =>
    m.frame(x + (vertical ? 0 : u), z + (vertical ? u : 0), h, angle, 0, tilt);
  const center = (length - 1) / 2;
  const top = low ? 0.39 : back ? 1.38 : 0.91;
  // Recessed courses in the joints. Carry the outer foundation down into shade.
  for (let start = 0; start < length; start += 4) {
    const span = Math.min(length - start, 4);
    local(start + (span - 1) / 2);
    const a = span / 2;
    m.carve(
      0,
      0,
      [
        [-a, -0.436],
        [-a, 0.436],
        [a, 0.436],
        [a, -0.436],
      ],
      [
        [-36, 1, 0x59667a],
        [-12, 1, 0x393445],
        [-7, 1, 0x2e253b],
        [-0.22, 1, 0x573345],
        [top * 0.53, 1, 0x733e39],
      ],
    );
  }
  const altar = braced ? Math.min(length * 0.63, 4.6) : 0;
  function course(left, end, crown) {
    while (left < end - 0.001) {
      const r = grain(left + seed, z + Number(crown)),
        q = grain(z + seed, left);
      let w = Math.min(end - left, (crown ? 1.18 : 0.83) + r * 1.58);
      if (end - left - w < 0.68) w = end - left;
      const h = top * (0.81 + 0.34 * q);
      const sandstone = tint(0x95453d, 0.71 + 0.37 * r, 0xe29652, q);
      local(left + w / 2, crown ? top * 0.57 : 0, crown ? (q - 0.5) * 0.18 : 0);
      if (!crown) {
        m.carve(
          0,
          0,
          rim(w, 0.97, r),
          [
            [-0.08, 0.96, 0x562f37],
            [top * 0.32, 1, 0x9b5140],
            [top * 0.41, 0.96, sandstone],
            [top * 0.45, 0.94, deep],
            [top * 0.62, 1, 0xb76c48],
          ],
          false,
        );
      } else {
        const high = h - top * 0.57;
        m.carve(0, 0, rim(w - 0.009, 1, q), [
          [0, 0.94, 0x693841],
          [high * 0.35, 1, sandstone],
          [high * 0.72, 0.99, sandstone],
          [high, 0.84, tint(sandstone, 1.08, 0xffd58c, 0.26)],
        ]);
        if (w > 1.33 && r > 0.58 && q < 0.42) {
          // Stepped lozenge frieze surviving in patches on the coping.
          const count = Math.floor(w / 0.59);
          for (let j = 0; j < count; j++) {
            if (grain(j, seed + left) < 0.18) continue;
            const u = (j - (count - 1) / 2) * 0.49;
            m.carve(
              u,
              0,
              [
                [-0.245, 0],
                [0, 0.205],
                [0.245, 0],
                [0, -0.205],
              ],
              [
                [high + 0.004, 1, 0x944432],
                [high + 0.016, 0.78, 0xf1b36a],
                [high + 0.019, 0.49, teal],
              ],
            );
          }
        } else if (r > 0.71) {
          // A branching fault, pale where the crust lifted on one side.
          const u = (q - 0.5) * w * 0.48,
            dir = q > 0.52 ? -1 : 1;
          for (const fork of [false, true]) {
            const path = fork
              ? [
                  [0, 0],
                  [0.13, 0.03],
                  [0.28, 0.18],
                ]
              : [
                  [-0.22, -0.38],
                  [-0.04, -0.19],
                  [0, 0],
                  [0.11, 0.25],
                  [0.09, 0.4],
                ];
            m.band(
              path.map(([a, b], i) => {
                a *= dir * (0.65 + r * 0.45);
                const d = i === path.length - 1 ? 0.002 : fork ? 0.009 : 0.017;
                return [
                  [u + a - d, high + 0.005, b, 0x844238],
                  [u + a, high + 0.008, b, 0xa15a3c],
                  [u + a + d, high + 0.005, b, 0xffd78a],
                ];
              }),
            );
          }
        } else if (q > 0.48 && r > 0.25) {
          // A crust of sand clings to the lowered end.
          const dir = q > 0.68 ? 1 : -1;
          m.band(
            Array.from({ length: 9 }, (_, i) => {
              const t = i / 4 - 1,
                u = t * w * 0.42,
                a = 1.01 - t * t;
              const v = dir * (0.14 + 0.038 * Math.sin(t * 5 + q * 13)) - 0.16 * t;
              const y = high + 0.045 * a - 0.017;
              return [
                [u, high - 0.04, v + 0.37 * a, 0xc37946],
                [u, y, v + 0.04 * a, 0xf2ba6e],
                [u, y + 0.014, v, 0xffd58a],
                [u, high - 0.024, v - 0.26 * a, 0xd48a4a],
              ];
            }),
          );
          for (let i = 0; i < 6; i++) {
            const u = (grain(r, i) - 0.5) * w * 0.7,
              v = dir * (0.06 + grain(i, q) * 0.31),
              a = 0.014 + 0.036 * grain(i, r);
            m.tri(
              m.point(u - a, high + 0.012, v, 0xb76a40),
              m.point(u + a, high + 0.013, v + a, ivory),
              m.point(u + a * 0.75, high + 0.019, v - a, 0xf9bd6e),
            );
          }
        }
      }
      left += w;
    }
  }
  course(-0.5, length - 0.5, false);
  if (altar) {
    course(-0.5, center - altar / 2, true);
    course(center + altar / 2, length - 0.5, true);
    local(center);
    m.carve(0, 0, rim(altar, 0.98, 0.3), [
      [top * 0.52, 0.97, deep],
      [top * 0.7, 1, 0xc68047],
      [top * 0.78, 0.98, teal],
      [top * 0.85, 0.99, 0x335159],
      [top * 0.92, 1, gold],
      [top, 0.94, 0xb26942],
    ]);
    if (back) {
      crown(m, x + center, z, top, seed);
    } else sun(m, 0, 0.015, top + 0.005, altar * 0.202);
    for (const sign of [-1, 1]) {
      local(center + sign * (altar / 2 + 0.21));
      m.carve(0, 0, rim(0.74, 0.99, 0.4), [
        [0, 0.86, deep],
        [0.21, 1, 0xc67542],
        [top * 0.76, 0.72, 0x994738],
        [top * 1.07, 1, gold],
        [top * 1.17, 0.73, 0xd98a47],
      ]);
    }
  } else course(-0.5, length - 0.5, true);
}

export function column(m, x, z, h, r, seed) {
  m.frame(x, z, 0, (seed - 0.5) * 0.15, 0, (seed - 0.5) * 0.23);
  const base = rim(r * 2, r * 1.93, seed);
  m.carve(0, 0, base, [
    [-0.2, 0.94, deep],
    [h * 0.33, 1, 0xb56742],
    [h * 0.39, 0.86, gold],
  ]);
  const shaft = Array.from({ length: 16 }, (_, i) => {
    const t = (-i * tau) / 16,
      k = r * (i % 2 ? 0.73 : 0.85);
    return [k * Math.cos(t), k * Math.sin(t), 0.027 * grain(i, seed)];
  });
  m.carve(0, 0, shaft, [
    [h * 0.36, 1, deep],
    [h * 0.49, 1.04, 0xe9a957],
    [h * 0.75, 0.89, 0xb96140],
    [h * 0.77, 1, teal],
    [h * 0.84, 1.13, 0x638979],
    [h * 0.87, 1.14, gold],
  ]);
  m.frame(x, z, h * 0.85, (seed - 0.5) * 0.15, 0, (seed - 0.5) * 0.23);
  m.carve(0, 0, base, [
    [0, 0.86, deep],
    [h * 0.075, 1.04, 0xe69c53],
    [h * 0.15, 0.88, 0xf3b96c],
  ]);
}

export function rubble(m, x, z) {
  const r = grain(x, z);
  m.frame(x, z, 0.02, r * 2 - 0.8, 0, (r - 0.52) * 0.59);
  m.carve(0, 0, rim(0.79, 0.66, r), [
    [-0.14, 0.94, deep],
    [0.18, 1, 0x925042],
    [0.36, 0.93, 0xc97b48],
    [0.4, 0.94, 0x66413c],
    [0.48, 0.91, 0xd69658],
    [0.53, 0.78, 0xe9ae6a],
  ]);
  if (r > 0.54)
    m.oval(
      -0.1,
      -0.02,
      0.168,
      0.19,
      [
        [0.53, 1, 0x8c4831],
        [0.563, 0.87, gold],
        [0.58, 0.64, teal],
      ],
      9,
      0.19,
    );
  m.oval(
    0.29,
    -0.12,
    0.19,
    0.29,
    [
      [0.06, 1, deep],
      [0.36, 0.91, 0xb76544],
      [0.52, 0.57, 0xf5b363],
    ],
    7,
    0.27,
  );
  for (let j = 0; j < 7; j++) {
    const a = j * 2.4,
      w = 0.05 + 0.14 * grain(x + j, z);
    m.frame(x + 0.37 * Math.cos(a), z + 0.36 * Math.sin(a), 0, a);
    m.oval(
      0,
      0,
      w,
      w * 0.77,
      [
        [-0.01, 1, deep],
        [w * 0.74, 0.88, 0xad5d3e],
        [w, 0.52, gold],
      ],
      6,
      0.29,
    );
  }
}

// Chambered shell with a broken tessellated border.
export function shell(m, x, z, s, y, seed) {
  m.frame(x, z, y, 0, 1);
  m.ring(
    0,
    0,
    0,
    tau,
    [
      [0.001, 0, 0x90503b],
      [1.35 * s, 0, 0xba764a],
      [1.53 * s, 0, 0x814839],
      [1.61 * s, 0.003, 0xe2a362],
      [1.65 * s, 0.003, 0x90503b],
      [1.96 * s, 0, 0x854737],
      [2 * s, 0.004, gold],
    ],
    64,
  );
  for (let j = 0; j < 32; j++) {
    const r = grain(seed, j),
      t = (j * tau) / 32;
    if (r < 0.1) continue;
    m.ring(
      0,
      0,
      t,
      t + 0.18,
      [
        [1.66 * s, 0.004, deep],
        [1.7 * s, 0.009, r > 0.35 ? teal : 0xad643e],
        [1.88 * s, 0.009, r > 0.35 ? 0x698775 : gold],
        [1.93 * s, 0.004, 0xffcd7c],
      ],
      3,
    );
  }
  // A pitted bed of ochre, picked out with an inner chase and worn teeth.
  m.ring(
    0,
    0,
    0,
    tau,
    [
      [1.31 * s, 0.004, 0x8a4535],
      [1.33 * s, 0.005, 0xe4a05a],
      [1.35 * s, 0.004, 0x955439],
    ],
    56,
  );
  for (let i = 0; i < 48; i++) {
    const t = (i * tau) / 48,
      r = grain(i + 4, seed);
    if (r < 0.23) continue;
    m.tri(
      ...[
        [t, 1.38],
        [t + 0.043, 1.49],
        [t + 0.096, 1.38],
      ].map(([a, d], j) =>
        m.point(
          s * d * Math.cos(a),
          0.006,
          s * d * Math.sin(a),
          j === 1 ? 0xc78044 : 0xe3ac68,
          0.65 + 0.3 * r,
        ),
      ),
    );
  }
  for (let i = 0; i < 26; i++) {
    const r = grain(i, seed);
    m.band(
      Array.from({ length: 5 }, (_, j) => {
        const a = (i + j * 0.242) * 0.41,
          radius = 0.108 * Math.exp(0.236 * a);
        return [
          [0.42, deep],
          [0.49, 0xae6443],
          [0.79, 0xe2a864],
          [0.94, 0xf6ca80],
          [1, 0x793d31],
        ].map(([k, c]) => {
          const t = a - 0.19 * Math.sin((k - 0.42) * 5);
          return [
            s * (0.19 + radius * k * Math.cos(t)),
            0.009 + 0.006 * Math.sin(j * 0.78),
            s * (0.18 + radius * k * Math.sin(t)),
            c,
            0.78 + 0.24 * r - 0.24 * (1 - Math.sin(j * 0.78)),
          ];
        });
      }),
    );
  }
}

// Three depths of cut in the upper sanctuary. The radials turn into a
// sunburst inside the broken arch. Each wedge has a separate stone return.
function crown(m, x, z, h, seed) {
  for (const sign of [-1, 1]) column(m, x + sign * 2, z, h + 1.09, 0.43, grain(sign, seed));
  m.facade(x, z - 0.19, h + 0.09);
  m.ring(
    0,
    0,
    -Math.PI,
    0,
    [
      [0.001, 0.21, 0xb64f2b],
      [0.52, 0.23, gold],
      [0.59, 0.24, ivory],
      [0.64, 0.18, deep],
      [1.38, 0.16, 0x305157],
      [1.52, 0.18, deep],
    ],
    32,
  );
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI + (i * Math.PI) / 13,
      r = grain(i, seed);
    m.ring(
      0,
      0,
      a + 0.038,
      a + 0.2,
      [
        [0.69, 0.197, 0x914329],
        [0.76, 0.23, gold],
        [1.08 + 0.2 * r, 0.22, i % 2 ? 0xb96a35 : ivory],
      ],
      2,
    );
    const b = i === 6 ? 1.99 : 1.58 + r * 0.28;
    m.ring(
      0,
      0,
      a + 0.007,
      a + 0.235,
      [
        [1.27, 0.04, deep],
        [1.29, 0.31, 0x723b32],
        [1.36, 0.41, gold],
        [b - 0.09, 0.39, i === 6 ? 0x498482 : 0xc57842],
        [b, 0.29, 0xe6a157],
        [b, -0.23, 0x8a4937],
      ],
      3,
    );
  }
  m.oval(
    0,
    0,
    0.42,
    0.42,
    [
      [0.24, 1, 0xa54125],
      [0.31, 0.87, 0xffb740],
      [0.39, 0.55, ivory],
    ],
    24,
  );
}

// The south wall descends into a second, buried arcade. Its recessed
// arches belong to the outside of the parapet, below walking height.
export function gallery(m, x, z, length, seed) {
  const count = Math.max(1, Math.round(length / 3.4)),
    w = length / count;
  for (let j = 0; j < count; j++) {
    const u = x - 0.5 + (j + 0.5) * w,
      r = grain(seed, j),
      a = w * 0.37;
    m.facade(u, z + 0.442, -2.12);
    m.band(
      [-a, 0, a].map((v) => [
        [v, 0, 5.7, 0x292035],
        [v, 0.002, 2.7, 0x241d32],
        [v, 0.002, 0, 0x311f31],
      ]),
    );
    m.ring(
      0,
      0,
      -Math.PI,
      0,
      [
        [0.001, 0.003, 0x311f31],
        [a, 0.004, 0x1e192f],
        [a + 0.17, 0.006, 0x804044],
      ],
      16,
    );
    for (let i = 0; i < 9; i++) {
      const t = -Math.PI + (i * Math.PI) / 9,
        k = 0.64 + 0.33 * grain(i, u);
      m.ring(
        0,
        0,
        t + 0.009,
        t + 0.34,
        [
          [a, 0.01, 0x553039],
          [a + 0.05, 0.042, 0xab5c3e, k],
          [a + 0.29, 0.044, 0xbc694a, k],
          [a + 0.34, 0.01, 0x63303b],
        ],
        2,
      );
    }
    for (const sign of [-1, 1]) {
      const b = sign * w * 0.431;
      m.band(
        [-0.18, -0.12, 0.12, 0.18].map((v, i) => {
          const k = [0.45, 1, 0.72, 0.39][i];
          return [
            [b + v, 0.028, 6, 0x2c2338],
            [b + v, 0.036, 2.6 + r, 0x4a2939, k],
            [b + v, 0.046, 0, 0xa45640, k],
            [b + v, 0.037, -0.24, 0xda8447, k],
          ];
        }),
      );
    }
    m.band(
      [-w / 2, w / 2].map((v) => [
        [v, 0.01, -1.56, deep],
        [v, 0.047, -1.63, 0xda8042],
        [v, 0.048, -1.78, 0x80403a],
        [v, 0.01, -1.94, 0x532c32],
      ]),
    );
  }
}

// Where the back wall has collapsed, long tilted beds still bridge
// two neighbouring stones. Smaller flakes have slid down the fracture.
export function collapse(m, x, z, r) {
  const tilt = (r - 0.45) * 0.76;
  m.frame(x, z, 1.33, 0, 0, tilt);
  m.carve(0, 0, rim(2.13, 0.91, r), [
    [-0.36, 0.89, deep],
    [0.1, 1, 0x984b3d],
    [0.21, 0.98, 0xd57743],
    [0.29, 0.91, 0xe5a052],
  ]);
  for (let i = 0; i < 5; i++) {
    const t = grain(i, x),
      u = (i - 2) * 0.348,
      a = 0.37 + 0.41 * t;
    m.frame(x + u, z + (t - 0.5) * 0.28, 1.57 + tilt * u, t * 0.9, 0, tilt + 0.4 - t);
    m.oval(
      0,
      0,
      a * 0.64,
      a * 0.46,
      [
        [-0.14, 1, deep],
        [0.15, 0.93, 0xad5440],
        [0.1 + t * t * 0.68, 0.48, 0xf0ab64],
      ],
      6,
      0.32,
    );
  }
}
