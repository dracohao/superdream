// Coastal plants and beach finds, all real geometry so that they cast and
// receive the live shadows. Leaves go in a LEAF batch: uv.x is how far the
// vertex sways in scene units, uv.y its gloss, wind the plant's phase and
// tree its occlusion. Trunks, driftwood and shells go in a PROP batch.
import {
  PI,
  abs,
  add,
  bell,
  cos,
  cross,
  dice,
  floor,
  hypot,
  ink,
  lerp,
  max,
  min,
  mix,
  noise,
  ramp,
  sat,
  seq,
  sin,
  smooth,
  sqrt,
  sub,
  tau,
  tint,
  unit,
} from "./natureKit.mjs";
import { sphere } from "./natureLand.mjs";

const up = [0, 1, 0];
const greens = [
  [0, ink(0x1f7042)],
  [0.4, ink(0x52a634)],
  [0.75, ink(0x8cc63a)],
  [1, ink(0xc2dc50)],
];

// A pointed leaf with a creased midrib. `dir` runs base to tip.
export function leafAt(
  mesh,
  {
    at,
    dir,
    side,
    length,
    width,
    dark,
    light,
    crease = 0.22,
    curl = 0.2,
    sway = 0,
    phase = 0,
    ao = 255,
    gloss = 0.5,
    broad = 0.42,
    roll = 0,
    plain = false,
  },
) {
  const n = unit(cross(side, dir)),
    f = n[1] < 0 ? [-n[0], -n[1], -n[2]] : n,
    base = mesh.count;
  const s = roll
    ? unit(
        add(
          side.map((v) => v * cos(roll)),
          f,
          sin(roll),
        ),
      )
    : side;
  const point = (u, w, lift, k) => {
    const p = add(add(add(at, dir, length * u), s, width * w), f, length * lift);
    p[1] -= curl * length * u * u;
    const lean = unit(add(f, s, -1.1 * crease * Math.sign(w)));
    mesh.point(p, lean, mix(dark, light, k), [sway * (0.35 + 0.65 * u), gloss], phase, ao);
  };
  if (plain) {
    // One fold down the middle is enough inside a bush or far off.
    point(0, 0, 0, 0.1);
    point(broad + 0.1, -0.5, crease * 0.5 * (width / length), 0.75);
    point(broad + 0.1, 0.5, crease * 0.5 * (width / length), 0.55);
    point(1, 0, 0, 1);
    for (const t of [0, 1, 2, 1, 3, 2]) mesh.indices.push(base + t);
    return;
  }
  point(0, 0, 0, 0);
  point(broad, -0.5, crease * 0.5 * (width / length), 0.62);
  point(broad, 0, 0, 0.35);
  point(broad, 0.5, crease * 0.5 * (width / length), 0.5);
  point(0.78, -0.27, crease * 0.3 * (width / length), 0.9);
  point(0.78, 0.27, crease * 0.3 * (width / length), 0.75);
  point(1, 0, 0, 1);
  for (const t of [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 5, 3, 2, 4, 6, 2, 6, 5]) mesh.indices.push(base + t);
}

// ---- grasses ---------------------------------------------------------------
export function blade(
  mesh,
  { at, height, heading, bend, width, root, tip, phase, ao = 255, fine = false, spike = false },
) {
  const dx = cos(heading),
    dz = sin(heading),
    base = mesh.count,
    side = [-dz, 0, dx],
    short = fine;
  const n = unit([dx * -0.35, 0.95, dz * -0.35]);
  for (const [t, w] of spike
    ? [[0, 1]]
    : short
      ? [
          [0, 1],
          [0.5, 0.85],
        ]
      : [
          [0, 0.8],
          [0.38, 1],
          [0.74, 0.62],
        ]) {
    const out = bend * height * t * t,
      y = height * t * (1 - 0.32 * bend * t);
    for (const s of [-1, 1])
      mesh.point(
        [
          at[0] + dx * out + side[0] * s * w * width,
          at[1] + y - 0.004,
          at[2] + dz * out + side[2] * s * w * width,
        ],
        n,
        mix(root, tip, t ** 1.2),
        [0.055 * height * t * t, 0.35],
        phase,
        lerp(ao * 0.45, 255, sat(t * 1.6)),
      );
  }
  mesh.point(
    [at[0] + dx * bend * height, at[1] + height * (1 - 0.32 * bend), at[2] + dz * bend * height],
    n,
    tip,
    [0.055 * height, 0.35],
    phase,
    255,
  );
  for (const t of spike
    ? [0, 1, 2]
    : short
      ? [0, 1, 2, 1, 3, 2, 2, 3, 4]
      : [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6])
    mesh.indices.push(base + t);
}
// Low meadow turf: many short blades with an undercoat of darker ones.
// Blades spring from one crooked line of roots and share them, which halves
// their cost.
export function turf(mesh, rand, at, size = 1, hue = 0.5) {
  const phase = rand(0, 255),
    blades = 7,
    roots = mesh.count,
    k = sat(hue + rand(-0.2, 0.2)),
    dark = tint(ramp(greens, k), 0.58);
  let turn = rand(0, tau),
    x = at[0],
    z = at[2];
  const foot = [];
  for (let i = 0; i <= blades; i++) {
    foot.push([x, z]);
    mesh.point([x, at[1] - 0.004, z], [0, 1, 0], dark, [0, 0.35], phase, 115);
    turn += rand(1.2, 2.6) * (rand() < 0.5 ? -1 : 1);
    const step = rand(0.017, 0.028) * size;
    x += cos(turn) * step;
    z += sin(turn) * step;
  }
  for (let i = 0; i < blades; i++) {
    const c = ramp(greens, sat(k + rand(-0.12, 0.12))),
      h = rand(0.07, 0.18) * size,
      bend = rand(0.25, 0.85),
      a = rand(0, tau);
    const [px, pz] = [(foot[i][0] + foot[i + 1][0]) / 2, (foot[i][1] + foot[i + 1][1]) / 2];
    mesh.point(
      [px + cos(a) * bend * h, at[1] + h * (1 - 0.32 * bend), pz + sin(a) * bend * h],
      unit([-0.35 * cos(a), 0.95, -0.35 * sin(a)]),
      tint(mix(c, ink(0xe9e06a), rand(0, 0.35)), rand(0.9, 1.2)),
      [0.055 * h, 0.35],
      phase,
      255,
    );
    mesh.indices.push(roots + i, roots + i + 1, roots + blades + 1 + i);
  }
}
// Marram: a tall blue-green fountain with straw at its foot.
export function marram(mesh, rand, at, size = 1) {
  const phase = rand(0, 255),
    n = floor(rand(16, 26) * sqrt(size));
  for (let i = 0; i < n; i++) {
    const a = rand(0, tau),
      r = rand(0, 0.075) * size,
      dry = rand() < 0.2;
    const c = dry ? ink(0xd9bf74) : mix(ink(0x4f9c48), ink(0xa4cf50), rand());
    blade(mesh, {
      at: [at[0] + cos(a) * r, at[1], at[2] + sin(a) * r],
      height: size * rand(0.26, 0.56) * (dry ? 0.75 : 1),
      heading: a + rand(-0.5, 0.5),
      bend: rand(0.25, 0.95),
      width: size * rand(0.008, 0.013),
      fine: i % 2 > 0,
      root: tint(c, 0.38),
      tip: tint(mix(c, ink(0xf0e4a0), 0.28), rand(0.95, 1.2)),
      phase,
      ao: 200,
    });
  }
}

// ---- flowers ---------------------------------------------------------------
export function blossom(
  mesh,
  rand,
  at,
  {
    size = 0.05,
    petals = 5,
    color,
    heart = ink(0xf6b62e),
    tilt = 0.35,
    stem = 0.12,
    cup = 0.25,
    phase = rand(0, 255),
  },
) {
  const a0 = rand(0, tau),
    t = rand(0, tau),
    axis = unit([sin(tilt) * cos(t), cos(tilt), sin(tilt) * sin(t) + 0.12]);
  const u = unit(cross(axis, [0.3, 0.1, 0.95])),
    v = cross(axis, u),
    top = [at[0], at[1] + stem, at[2]];
  if (stem > 0)
    blade(mesh, {
      at,
      height: stem,
      heading: t,
      bend: 0.05,
      width: 0.006,
      root: ink(0x4c7d34),
      tip: ink(0x82b04a),
      phase,
    });
  const sway = 0.055 * stem;
  for (let i = 0; i < petals; i++) {
    const a = a0 + (tau * i) / petals,
      w = ((petals > 6 ? 0.7 : 0.88) * PI) / petals,
      base = mesh.count;
    const at2 = (ang, r, lift) =>
      add(add(add(top, u, cos(ang) * r * size), v, sin(ang) * r * size), axis, lift * size);
    const c = tint(color, rand(0.88, 1.08)),
      n = unit(add(axis, add([0, 0, 0], u, cos(a)), 0.25));
    mesh.point(top, axis, tint(color, 0.62), [sway, 0.1], phase, 230);
    mesh.point(at2(a - w, 0.62, cup), n, c, [sway, 0.1], phase, 255);
    if (petals > 6) mesh.point(at2(a, 1.04, cup * 1.1), n, tint(c, 1.08), [sway, 0.1], phase, 255);
    else
      for (const [q, k] of [
        [-0.55, 1.1],
        [0.55, 1.06],
      ])
        mesh.point(at2(a + w * q, 1.0, cup * 1.1), n, tint(c, k), [sway, 0.1], phase, 255);
    mesh.point(at2(a + w, 0.62, cup), n, tint(c, 0.94), [sway, 0.1], phase, 255);
    for (const q of petals > 6 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2, 0, 2, 3, 0, 3, 4])
      mesh.indices.push(base + q);
  }
  const base = mesh.count,
    ring = 5;
  mesh.point(add(top, axis, size * 0.24), axis, tint(heart, 1.15), [sway, 0], phase, 255);
  for (let i = 0; i < ring; i++) {
    const a = (tau * i) / ring;
    mesh.point(
      add(add(add(top, u, cos(a) * size * 0.25), v, sin(a) * size * 0.25), axis, size * 0.1),
      unit(add(axis, u, cos(a))),
      tint(heart, 0.8),
      [sway, 0],
      phase,
      255,
    );
  }
  for (let i = 0; i < ring; i++) mesh.tri(base, base + 1 + i, base + 1 + ((i + 1) % ring));
}

// ---- shrubs and runners ------------------------------------------------------
// Sea grape and beach hibiscus: a mound of separate, glossy leaves.
export function shrub(
  mesh,
  rand,
  at,
  { radius = 0.5, height = 0.42, leaves = 210, size = 0.13, hue = 0.4, bloom, blooms = 0, plain = false },
) {
  const phase = rand(0, 255),
    salt = rand(0, 99);
  for (let i = 0; i < leaves; i++) {
    const a = i * 2.39996 + rand(-0.4, 0.4),
      e = 1 - (i + 0.5) / leaves,
      shell = i % 3 ? rand(0.86, 1.06) : rand(0.5, 0.82);
    const y = e ** 0.85,
      r = sqrt(max(0, 1 - y * y)),
      swell = 1 + 0.32 * noise(cos(a) * 1.5 + salt, y * 2, sin(a) * 1.5);
    const p = [
      at[0] + cos(a) * r * radius * shell * swell,
      at[1] + 0.03 + y * height * shell * swell,
      at[2] + sin(a) * r * radius * shell * swell,
    ];
    const dir = unit([cos(a) * (0.55 + r), 0.62 * y + rand(-0.35, 0.35), sin(a) * (0.55 + r)]),
      side = unit(cross(dir, add(up, [rand(-0.6, 0.6), 0, rand(-0.6, 0.6)])));
    const inner = i % 3 === 0 ? 0.42 : 1,
      k = sat(hue + 0.38 * (y - 0.4) + rand(-0.16, 0.16)),
      c = ramp(greens, k);
    const s = size * rand(0.72, 1.2);
    leafAt(mesh, {
      at: p,
      dir,
      side,
      length: s,
      width: s * rand(0.62, 0.8),
      dark: tint(c, 0.42 * inner),
      light: tint(c, 1.12 * inner),
      curl: rand(0.1, 0.4),
      sway: 0.012 * (0.3 + y),
      phase,
      ao: 255 * inner * lerp(0.4, 1, sat(y * 1.5 + 0.15)),
      gloss: 0.55,
      roll: rand(-0.4, 0.4),
      plain: plain || i % 3 === 0,
    });
  }
  for (let i = 0; i < blooms; i++) {
    const a = rand(0, tau),
      y = rand(0.35, 0.95),
      r = sqrt(1 - y * y);
    blossom(
      mesh,
      rand,
      [
        at[0] + cos(a) * r * radius * 1.05,
        at[1] + 0.05 + y * height * 1.06,
        at[2] + sin(a) * r * radius * 1.05,
      ],
      { size: rand(0.05, 0.075), color: bloom, tilt: 0.7, stem: 0.02, cup: 0.35, phase },
    );
  }
}
// Beach morning glory: runners feeling their way down onto open sand.
export function runner(
  mesh,
  rand,
  ground,
  [x, z],
  heading,
  length,
  { size = 0.075, bloom = ink(0xe58ac0), blooms = 0.12 } = {},
) {
  const phase = rand(0, 255),
    steps = floor(length / 0.05);
  for (let i = 0; i < steps; i++) {
    heading += rand(-0.24, 0.24);
    x += cos(heading) * 0.05;
    z += sin(heading) * 0.05;
    const y = ground(x, z),
      k = 1 - 0.5 * (i / steps);
    for (const s of [-1, 1]) {
      if (rand() < 0.22) continue;
      const a = heading + s * rand(0.7, 1.5),
        dir = unit([cos(a), rand(0.18, 0.7), sin(a)]),
        c = ramp(greens, rand(0.32, 0.72));
      leafAt(mesh, {
        at: [x, y + 0.012, z],
        dir,
        side: unit(cross(dir, up)),
        length: size * k * rand(0.8, 1.25),
        width: size * k * rand(0.8, 1.1),
        broad: 0.55,
        dark: tint(c, 0.5),
        light: tint(c, 1.1),
        curl: 0.15,
        phase,
        sway: 0.002,
        ao: 235,
        gloss: 0.6,
        roll: rand(-0.35, 0.35),
      });
    }
    if (rand() < blooms)
      blossom(mesh, rand, [x + rand(-0.03, 0.03), y, z + rand(-0.03, 0.03)], {
        size: size * 0.72,
        color: bloom,
        heart: ink(0xfff0f6),
        petals: 5,
        stem: 0.07,
        cup: 0.45,
        phase,
      });
  }
}

// ---- palms -----------------------------------------------------------------
export function palm(
  leaves,
  wood,
  { at, height = 3, lean = [0.5, 0], seed = 1, crown = 1, fronds = 17, pairs = 30, sides = 9, rings = 16 },
) {
  const rand = dice(seed),
    phase = rand(0, 255),
    salt = rand(0, 99);
  // The trunk leaves the ground at a slant and corrects itself on the way up.
  const spine = (t) => [
    at[0] + lean[0] * (1.6 * t - 0.6 * t * t),
    at[1] - 0.06 + height * t,
    at[2] + lean[1] * (1.6 * t - 0.6 * t * t),
  ];
  const girth = (t) => crown * (0.066 + 0.075 * exp1(t * 9) + 0.012 * bell((t - 0.98) / 0.05));
  const bark = [];
  for (let i = 0; i < sides; i++) {
    const a = (tau * i) / sides;
    bark.push(
      seq(rings, (j) => {
        const t = (j / (rings - 1)) ** 1.25,
          c = spine(t),
          r = girth(t) * (1 + 0.05 * noise(cos(a) * 1.4, t * 7, sin(a) * 1.4 + salt));
        const grain = noise(cos(a) * 2.6 + salt, t * 40, sin(a) * 2.6);
        const k = mix(ink(0x8d7460), ink(0xc4a484), sat(0.5 + 0.7 * grain));
        return {
          p: [c[0] + cos(a) * r, c[1], c[2] + sin(a) * r],
          c: k,
          uv: [t * height, 0.02 + (i <= sides / 2 ? i : sides - i) / sides],
          tree: 255 * lerp(0.45, 1, sat(t * 9)) * lerp(1, 0.55, smooth(0.86, 1, t)),
        };
      }),
    );
  }
  wood.sheet(bark, { closed: true });
  const top = spine(1);
  for (let i = 0; i < 5; i++)
    nut(
      wood,
      rand,
      [
        top[0] + cos(i * 1.4 + salt) * 0.11 * crown,
        top[1] - 0.05 * crown + rand(-0.03, 0.03),
        top[2] + sin(i * 1.4 + salt) * 0.11 * crown,
      ],
      0.062 * crown,
    );
  for (let i = 0; i < fronds; i++) {
    const age = i / (fronds - 1),
      a = i * 2.39996 + rand(-0.2, 0.2) + salt;
    const rise = lerp(1.25, -0.28, age ** 0.8) + rand(-0.1, 0.1),
      droop = lerp(1.35, 1.75, rand()),
      len = crown * lerp(1.15, 1.55, sin(PI * sat(0.2 + age * 0.7))) * rand(0.9, 1.08);
    const wilt = age > 0.9 ? rand(0.3, 0.85) : 0;
    const fresh = ramp(greens, sat(lerp(0.8, 0.26, age) + rand(-0.08, 0.08))),
      leafC = mix(fresh, ink(0xb48a4a), wilt);
    frond(leaves, {
      at: top,
      heading: a,
      rise,
      droop,
      length: len,
      pairs,
      color: leafC,
      phase,
      twist: rand(-0.35, 0.35),
      rand,
      ao: lerp(1, 0.62, age),
      scale: crown,
    });
  }
}
const exp1 = (x) => Math.exp(-x);
function nut(mesh, rand, at, r) {
  const ball = sphere(1),
    base = mesh.count,
    c = mix(ink(0x7d9a3a), ink(0x9a6a3c), rand());
  ball.v.forEach((d) =>
    mesh.point(
      add(at, [d[0] * r, d[1] * r * 1.15, d[2] * r]),
      d,
      tint(c, lerp(0.6, 1.1, sat(0.5 + 0.5 * d[1]))),
      [0, 0],
      0,
      170,
    ),
  );
  for (const f of ball.f) mesh.tri(...f.map((q) => base + q));
}
function frond(mesh, { at, heading, rise, droop, length, pairs, color, phase, twist, rand, ao, scale }) {
  const out = [cos(heading), 0, sin(heading)],
    flat = [-out[2], 0, out[0]];
  let p = [...at],
    e = rise;
  const steps = pairs,
    ds = length / steps,
    path = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      dir = [out[0] * cos(e), sin(e), out[2] * cos(e)];
    path.push({ p: [...p], dir, t });
    p = add(p, dir, ds);
    e -= (droop / steps) * (0.35 + 1.3 * t);
  }
  // Rachis: a flat ribbon, pale on top.
  const base = mesh.count,
    rib = mix(color, ink(0xe2d08a), 0.55);
  for (const { p, dir, t } of path) {
    const w = scale * lerp(0.021, 0.004, t),
      n = unit(cross(flat, dir));
    for (const s of [-1, 1])
      mesh.point(
        add(p, flat, s * w),
        n[1] < 0 ? n.map((q) => -q) : n,
        tint(rib, 0.95),
        [0.05 * scale * t * t, 0.4],
        phase,
        255 * ao,
      );
  }
  for (let i = 0; i < steps; i++)
    mesh.indices.push(
      base + 2 * i,
      base + 2 * i + 1,
      base + 2 * i + 2,
      base + 2 * i + 1,
      base + 2 * i + 3,
      base + 2 * i + 2,
    );
  for (let i = 2; i <= steps; i++) {
    const { p, dir, t } = path[i],
      span = scale * 0.52 * smooth(0.02, 0.26, t) * (1 - 0.66 * smooth(0.55, 1.04, t));
    const n = unit(cross(flat, dir)),
      top = n[1] < 0 ? n.map((q) => -q) : n;
    for (const s of [-1, 1]) {
      if (rand() < 0.035) continue;
      // Leaflets sweep toward the tip, lift off the rib, then hang.
      const sweep = lerp(0.45, 1.15, t) + rand(-0.07, 0.07),
        L = span * rand(0.9, 1.08),
        w = scale * 0.03 * rand(0.85, 1.15);
      let d = unit(
        add(
          add(
            dir.map((q) => q * sin(sweep)),
            flat,
            s * cos(sweep),
          ),
          top,
          0.34 + s * twist * 0.4,
        ),
      );
      let q = p,
        c0 = tint(color, rand(0.84, 1.1));
      const first = mesh.count,
        across = unit(cross(d, top));
      for (let j = 0; j <= 2; j++) {
        const u = j / 2,
          ww = w * [0.62, 1, 0][j],
          nn = unit(add(top, across, 0.5 * s));
        const c = mix(tint(c0, 0.55), mix(c0, ink(0xe6e27a), 0.34 * u), sat(0.25 + u));
        const sway = scale * (0.05 * t * t + 0.022 * u),
          open = 255 * ao * lerp(0.55, 1, sat(u + 0.35));
        for (const k of j < 2 ? [-1, 1] : [0])
          mesh.point(add(q, across, k * ww), nn, c, [sway, 0.7], phase + 6 * t, open);
        q = add(q, d, L / 2);
        d = unit(add(d, up, -0.55 - 0.15 * u));
      }
      mesh.indices.push(
        first,
        first + 1,
        first + 2,
        first + 1,
        first + 3,
        first + 2,
        first + 2,
        first + 3,
        first + 4,
      );
    }
  }
}

// ---- finds -----------------------------------------------------------------
// Tube along a bent path. Used for driftwood and its broken branches.
export function driftwood(mesh, rand, ground, [x, z], heading, length, girth, branches = 2) {
  const salt = rand(0, 99),
    kink = rand(-0.35, 0.35),
    sides = 9,
    rows = 22;
  const spine = (t) => {
    const u = (t - 0.5) * length,
      v = kink * length * 0.22 * sin(PI * t);
    const px = x + cos(heading) * u - sin(heading) * v,
      pz = z + sin(heading) * u + cos(heading) * v;
    return [px, ground(px, pz) + girth * 0.55 + 0.05 * length * smooth(0.7, 1, t), pz];
  };
  const limb = (path, r0, r1) => {
    const strips = [];
    for (let i = 0; i < sides; i++) {
      const a = (tau * i) / sides;
      strips.push(
        seq(rows, (j) => {
          const t = j / (rows - 1),
            c = path(t),
            d = unit(sub(path(min(1, t + 0.05)), path(max(0, t - 0.05)))),
            s = unit(cross(d, up)),
            v = cross(s, d);
          const groove = noise(cos(a) * 3.1 + salt, t * 5, sin(a) * 3.1),
            r = lerp(r0, r1, t) * (1 + 0.26 * groove) * smooth(-0.02, 0.05, t) * smooth(1.03, 0.94, t);
          const k = mix(
            mix(ink(0x9a8878), ink(0xe2d2ba), sat(0.5 + 1.3 * groove)),
            ink(0x6c5648),
            0.6 * smooth(0.1, -0.5, groove),
          );
          const lift = sin(a) * r;
          return {
            p: add(add(c, s, cos(a) * r), v, lift),
            c: k,
            tree: 255 * lerp(0.35, 1, sat(0.55 + 0.6 * sin(a))),
          };
        }),
      );
    }
    mesh.sheet(strips, { closed: true });
  };
  limb(spine, girth, girth * 0.52);
  for (let b = 0; b < branches; b++) {
    const t0 = rand(0.35, 0.85),
      from = spine(t0),
      a = heading + rand.pick([-1, 1]) * rand(0.5, 1.1),
      l = length * rand(0.14, 0.26);
    limb(
      (t) => [from[0] + cos(a) * l * t, from[1] + l * (0.55 * t - 0.2 * t * t), from[2] + sin(a) * l * t],
      girth * 0.42,
      girth * 0.14,
    );
  }
}
export function pebble(mesh, rand, at, r, c) {
  const ball = sphere(r > 0.02 ? 1 : 0),
    base = mesh.count,
    salt = rand(0, 99),
    a = rand(0, tau),
    sx = rand(0.8, 1.35),
    sy = rand(0.42, 0.7);
  ball.v.forEach((d) => {
    const k = r * (1 + 0.2 * noise(d[0] * 1.4 + salt, d[1] * 1.4, d[2] * 1.4)),
      q = [d[0] * k * sx, d[1] * k * sy, d[2] * k];
    mesh.point(
      [
        at[0] + q[0] * cos(a) + q[2] * sin(a),
        at[1] + q[1] + r * sy * 0.45,
        at[2] - q[0] * sin(a) + q[2] * cos(a),
      ],
      unit([(d[0] * cos(a)) / sx + d[2] * sin(a), d[1] / sy, (-d[0] * sin(a)) / sx + d[2] * cos(a)]),
      tint(c, 1 + 0.25 * noise(d[0] * 3, d[1] * 3 + salt, d[2] * 3)),
      [0, 0],
      0,
      255 * lerp(0.45, 1, sat(0.6 + d[1])),
    );
  });
  for (const f of ball.f) mesh.tri(...f.map((q) => base + q));
}
// Half-buried scallop with radiating ribs.
export function scallop(mesh, rand, at, r, c) {
  const a0 = rand(0, tau),
    ribs = 25,
    rows = 6,
    tip = rand(0.1, 0.35);
  const grid = seq(ribs, (i) => {
    const a = lerp(-1.18, 1.18, i / (ribs - 1)),
      rib = i % 2;
    return seq(rows, (j) => {
      const u = 0.06 + 0.94 * (j / (rows - 1)),
        R = r * u * (1 - 0.1 * (a / 1.18) ** 2) * (1 + 0.025 * rib);
      const x = sin(a) * R,
        z = cos(a) * R - r * 0.4,
        y =
          r * (0.36 * sin(PI * 0.5 * (1 - u) + 0.35) * (1 - 0.5 * (a / 1.2) ** 2) + 0.035 * rib) +
          z * tip * 0.6;
      return {
        p: [at[0] + x * cos(a0) + z * sin(a0), at[1] + y - 0.06 * r, at[2] - x * sin(a0) + z * cos(a0)],
        c: tint(mix(c, ink(0xfff3e2), 0.5 + 0.4 * sin(u * 17)), rib ? 1.05 : 0.72),
        tree: 255,
      };
    });
  });
  mesh.sheet(grid);
}
export function starfish(mesh, rand, at, r, c) {
  const a0 = rand(0, tau),
    rows = 5,
    around = 40,
    grid = [];
  for (let i = 0; i < around; i++) {
    const a = (tau * i) / around,
      arm = 0.5 + 0.5 * cos(5 * a),
      reach = r * lerp(0.3, 1, arm ** 2.6) * (1 + 0.06 * sin(a * 2 + a0));
    grid.push(
      seq(rows, (j) => {
        const u = j / (rows - 1),
          R = reach * u,
          y = r * 0.2 * (1 - u * u) * lerp(1, 0.8, u) + 0.004;
        return {
          p: [at[0] + cos(a + a0) * R, at[1] + y, at[2] + sin(a + a0) * R],
          c: mix(tint(c, 0.7), tint(mix(c, ink(0xffd49a), 0.4), 1.1), sat(1.1 - u) * (j % 2 ? 0.55 : 1)),
          tree: 255 * lerp(1, 0.55, u ** 3),
        };
      }),
    );
  }
  mesh.sheet(grid, { closed: true, flip: true });
}
// One worn print pressed into dry sand: a heel, a waist and a broad tread,
// with the pushed-up rim slumping back in. It is laid over the ground sheet
// and meets it at the edge, so only the prints pay for close detail.
// `sand(x,z)` returns the ground there as {y, c, s, shade}.
export function footprint(mesh, sand, { x, z, heading, side = 1, depth = 1 }) {
  const c = cos(heading),
    s = sin(heading),
    long = 0.19,
    wide = 0.125,
    e = 0.06;
  // Depth of the print at a point: a shallow bowl, deepest at heel and ball,
  // with a low soft bank where the sand was pushed aside.
  const press = (u, v) => {
    const q = v * side + 0.1 * (1 - u * u),
      a = hypot((u + 0.42) / 0.34, q / 0.42),
      b = hypot((u - 0.2) / 0.5, q / (0.52 - 0.08 * u));
    const r = -Math.log(Math.exp(-5 * a) + Math.exp(-5 * b)) / 5,
      edge = smooth(1, 0.8, abs(u)) * smooth(1, 0.8, abs(v));
    return depth * edge * (-0.02 * smooth(1.18, 0.1, r) + 0.0012 * bell((r - 1.28) / 0.22));
  };
  mesh.sheet(
    seq(15, (i) =>
      seq(11, (j) => {
        const u = lerp(-1, 1, i / 14),
          v = lerp(-1, 1, j / 10),
          px = x + c * u * long - s * v * wide,
          pz = z + s * u * long + c * v * wide;
        const at = sand(px, pz),
          y = press(u, v),
          du = (press(u + 0.04, v) - press(u - 0.04, v)) / (0.08 * long),
          dv = (press(u, v + 0.04) - press(u, v - 0.04)) / (0.08 * wide);
        const gx = (sand(px + e, pz).y - sand(px - e, pz).y) / (2 * e) + du * c - dv * s,
          gz = (sand(px, pz + e).y - sand(px, pz - e).y) / (2 * e) + du * s + dv * c;
        return {
          p: [px, at.y + 0.003 + y, pz],
          n: unit([-gx, 1, -gz]),
          c: tint(at.c, 1 + 11 * min(0, y)),
          uv: [at.s, at.ripple * smooth(0.55, 1, max(abs(u), abs(v)))],
          tree: 255 * at.shade,
        };
      }),
    ),
    { flip: true, keep: true },
  );
}
// Drying weed left along the last high tide.
export function wrack(mesh, rand, ground, [x, z], heading, length) {
  const base = mesh.count,
    steps = max(4, floor(length / 0.04)),
    w0 = rand(0.007, 0.016),
    c = mix(ink(0x4a3a24), ink(0x7a6a34), rand());
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      w = w0 * sin(PI * (0.08 + 0.88 * t)) * (1 + 0.4 * sin(i * 1.7));
    heading += rand(-0.45, 0.45);
    x += cos(heading) * 0.04;
    z += sin(heading) * 0.04;
    const y = ground(x, z) + 0.006 + 0.012 * abs(sin(i * 0.9));
    for (const s of [-1, 1])
      mesh.point(
        [x - sin(heading) * w * s, y + 0.004 * s, z + cos(heading) * w * s],
        unit([0.3 * s, 1, 0.2]),
        tint(c, rand(0.8, 1.25)),
        [0, 0.8],
        0,
        220,
      );
  }
  for (let i = 0; i < steps; i++)
    mesh.indices.push(
      base + 2 * i,
      base + 2 * i + 1,
      base + 2 * i + 2,
      base + 2 * i + 1,
      base + 2 * i + 3,
      base + 2 * i + 2,
    );
}
