import { BufferGeometry, Float32BufferAttribute, Color } from "three";
import { sculpt } from "../../brush/brush.mjs";

// The event islands share the ferry, but have very different bedrock.
export function islandCoast(scene, at, caldera) {
  const { sin, cos, PI, abs, min, max, hypot } = Math;
  const cx = caldera ? 10 : 15,
    dock = caldera ? 18 : 24;
  let seed = 5281 + cx;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const range = (a, b) => a + (b - a) * rand();
  const sat = (t) => min(1, max(0, t));
  const blend = (a, b, t) => new Color(a).lerp(new Color(b), sat(t));
  const grain = (x, z) =>
    0.42 * sin(2.7 * x + sin(4 * z)) + 0.33 * cos(3.5 * z - x) + 0.25 * sin(9 * x + 7 * z);
  let pos = [],
    rgb = [],
    faces = [];
  function point(x, y, z, color, l = 1) {
    const c = new Color(color);
    rgb.push(c.r * l, c.g * l, c.b * l);
    return pos.push(x, y, z) / 3 - 1;
  }
  function flush(name, material = 0) {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new Float32BufferAttribute(rgb, 3));
    g.setIndex(faces);
    sculpt(scene, g, 0xffffff, 0, 0, 0, material).name = name;
    pos = [];
    rgb = [];
    faces = [];
  }
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      faces.push(a + i, b + i, b + j, a + i, b + j, a + j);
    }
  }
  // Distance inland. Retain the two points of the southern bench and
  // the enclosed spring behind Navel's vent.
  function coast(x, z) {
    const u = abs(x - cx);
    const d = caldera
      ? min(5.68 - abs(z - 8), 7.57 - u, 9.56 - 0.81 * u - abs(z - 8))
      : min(19.45 - z, (z - 0.71 - u) * 0.72, 12.9 - u, z - 3.1);
    return d + 0.23 * grain(x * 0.56, z * 0.56) + 0.09 * grain(x * 1.6, z * 1.6);
  }
  const pool = (x, z) => (caldera ? hypot((x - 10) * 0.85, z - 6.24) - 1.49 + 0.13 * grain(x, z) : 9);
  const triangle = (x, z) => min(15.47 - z, (z - 7.04 - 1.56 * abs(x - 15)) * 0.54);
  const tide = -0.31;
  const beds = [];
  // A single weathered shoulder. The sandstone rolls back gradually,
  // while the vent exposes taller, tilted faces of oxidized lava.
  function bed(x, z, w, h, d, y = -0.4, reef = false) {
    const lava = caldera && !reef;
    const phase = rand() * 2 * PI,
      lean = range(-0.12, 0.12);
    const dip = lava ? range(-0.17, 0.17) : 0.17 * cos(x * 0.83);
    const foot = reef ? 0x33596a : lava ? 0x5e4750 : 0x886454;
    const face = reef ? 0x507775 : lava ? 0x895453 : 0xb4815c;
    const weathering = 0.5 + 0.5 * cos(x * 1.17 + z * 0.53);
    const crown = reef
      ? 0x719483
      : lava
        ? blend(0xa56757, 0xbb8060, weathering)
        : blend(0xc08c63, 0xd6b67f, weathering);
    const n = lava ? 11 : reef ? 10 : 16;
    const head = range(0.76, 0.9);
    const slope = !caldera && z > 5.4 && z < 14 ? Math.sign(x - cx) * 0.86 : 0;
    const layers = lava
      ? [
          [0, 1, foot],
          [0.28, 0.94, face],
          [0.62, head, face],
          [0.88, head + 0.04, face],
          [0.96, head - 0.03, crown],
          [1, head - 0.19, crown],
        ]
      : [
          [0, 0.97, foot],
          [0.32, 0.97, foot],
          [0.53, 0.91, face],
          [0.72, 0.96, face],
          [0.86, 0.93, face],
          [0.97, head, crown],
          [1, head - 0.18, crown],
        ];
    // Clip the skirts against the approach lanes, leaving room for the
    // actor's feet on both sides of each one-tile bend.
    function rim(X, Y, Z, c, l) {
      if (caldera && !reef && z < 11) {
        if (z < 3.5) Z = min(Z, 3.58);
        if (z > 4 && z < 10 && abs(x - cx) > 4.5 && Z > 5.42)
          X = cx + Math.sign(x - cx) * max(abs(X - cx), 4.4);
        if (abs(x - cx) < 3.5 && z > 5 && z < 10) {
          // Keep the flanking columns behind the arch reveal.
          if (z > 9 && Z > 9.35) X = cx + Math.sign(x - cx) * max(1.03, abs(X - cx));
          if (Z < 5.46) X = cx + Math.sign(X - cx) * min(abs(X - cx), 2.59);
          if (Z > 9.46) X = cx + Math.sign(X - cx) * min(abs(X - cx), 2.58);
          else X = cx + Math.sign(X - cx) * min(abs(X - cx), 3.6);
        }
      } else if (!caldera && z < 16.8 && abs(x - cx) > z - 2.1) {
        const u = max(abs(X - cx), min(10.65, Z - 2.36));
        X = cx + Math.sign(x - cx) * u;
      }
      if (!caldera && z > 17 && abs(x - cx) < 2) X = cx + Math.sign(x - cx) * max(0.58, abs(X - cx));
      if (!caldera && z < 5.4) Z = min(Z, 5.55);
      point(X, Y, Z, c, l);
    }
    let prev;
    for (const [t, r, c] of layers) {
      const start = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const a = (2 * PI * i) / n,
          u = cos(a),
          v = sin(a);
        const fold = sin(3 * a + phase) + 0.52 * cos(5 * a - phase);
        const R = r * (1 + (lava ? 0.105 : 0.075) * fold + 0.065 * cos(2 * a + phase + 3 * t));
        const lift = t * (1 + R * (dip * u + 0.04 * fold - 0.07 * v));
        const dz = d * R * v;
        const light = 0.96 + 0.105 * cos(2 * a + phase) + 0.055 * fold + 0.065 * sin(a + phase + t);
        rim(x + w * (R * u + lean * t) + slope * dz, y + h * lift, z + dz, c, light);
      }
      if (prev !== undefined) join(prev, start, n);
      prev = start;
    }
    const center = point(x + lean * w, y + h, z, crown, 1.04);
    for (let i = 0; i < n; i++) faces.push(prev + i, center, prev + ((i + 1) % n));
    beds.push([x, z, w, d]);
  }
  if (caldera) {
    for (const side of [-1, 1]) {
      const ridge = (u, z, w, h, d) => bed(cx + side * u, z, w, h, d);
      ridge(6.32, 6.6, 1.66, side < 0 ? 3.74 : 2.85, 2.35);
      ridge(5.66, 4.21, 1.38, 1.89, 1.52);
      ridge(6.51, 9.16, 1.67, 2.05, 1.93);
      ridge(5.28, 11.5, 2.01, 1.49, 1.51);
      ridge(3.53, 12.77, 1.16, 1.09, 1.17);
      ridge(2.56, 13.24, 0.87, 0.89, 0.71);
      ridge(2.63, 7.84, 1.21, side < 0 ? 3.26 : 4.13, 1.97);
      ridge(2.16, 6.05, 0.87, 2.24, 1.39);
      ridge(2, 9.38, 0.96, 2.01, 1.17);
      ridge(1.46, 9.47, 0.69, 2.56, 0.99);
      ridge(3.51, 2.97, 1.89, 1.37, 0.79);
    }
    bed(9.55, 2.86, 2.47, 1.72, 0.89);
    bed(10.23, 8.19, 1.99, 4.76, 0.93);
    bed(9.4, 8.57, 1.43, 3.58, 0.71);
    for (const [x, z] of [
      [2.5, 1.5],
      [4.5, 16.5],
      [13.5, 16.5],
      [16.5, 15.5],
      [4.5, 19.5],
      [15.5, 20.5],
    ]) {
      bed(x, z, 0.87, range(0.71, 1.35), 0.71, -0.44, true);
      bed(x - 0.62, z + 0.23, 0.55, 0.62, 0.46, -0.41, true);
    }
  } else {
    bed(13.48, 4.98, 1.94, 1.09, 0.89);
    bed(16.18, 4.61, 2.26, 1.37, 0.99);
    for (const side of [-1, 1]) {
      bed(cx + side * 6.5, 15.62, 1.17, 1.56, 1.13);
      bed(cx + side * 6.04, 16.32, 0.74, 0.87, 0.64);
      // Low, overlapping shelves fall away from the landing.
      for (const [u, z, w, h] of side < 0
        ? [
            [1.79, 18, 1.32, 1.08],
            [4.36, 18.1, 2.27, 1.39],
            [7.33, 18, 1.61, 0.91],
            [10.35, 18.09, 2.24, 1.18],
          ]
        : [
            [1.96, 18.15, 1.52, 1.24],
            [5.29, 17.92, 2.34, 1.02],
            [8.32, 18.04, 1.38, 1.36],
            [10.77, 18.11, 1.93, 1.12],
          ])
        bed(cx + side * u, z, w, h, 1.39);
      for (const [z, h] of [
        [6.12, 1.06],
        [8.38, 1.27],
        [10.24, 0.88],
        [12.35, 1.19],
        [14.46, 1.31],
        [16.54, 0.91],
      ])
        bed(cx + side * min(12.18, z - 1.53), z, 1.15, h + 0.12 * side * sin(z), 1.72);
    }
  }
  if (caldera) {
    // A vaulted throat, deepening into the rock north of the warp.
    const arch = [
      [-0.91, 0],
      [-0.86, 0.72],
      [-0.71, 1.22],
      [-0.42, 1.54],
      [0.18, 1.61],
      [0.61, 1.34],
      [0.82, 0.98],
      [0.89, 0.54],
      [0.94, 0],
    ];
    let prev;
    for (const [z, r, c] of [
      [9.56, 0.97, 0x090819],
      [10.09, 1, 0x261d31],
      [10.23, 1.08, 0x975f51],
      [10.14, 1.31, 0xab7059],
      [9.51, 1.74, 0x88544e],
    ]) {
      const start = pos.length / 3;
      for (const [u, v] of arch)
        point(10 + r * u, r * v * 1.14, z + 0.126 * sin(u * 7), c, 0.98 + 0.06 * sin(3 * u));
      for (let i = 0; i < arch.length - 1; i++) {
        const k = start + i;
        if (prev === undefined) {
          if (i < arch.length - 2) faces.push(start + 8, k + 1, k);
        } else faces.push(prev + i, k + 1, k, prev + i, prev + i + 1, k + 1);
      }
      prev = start;
    }
  }
  flush("Cliff beds");

  function shade(x, z) {
    let light = 1;
    for (const [a, b, w, d] of beds) {
      if (abs(x - a) > w + 0.83 || abs(z - b) > d + 0.83) continue;
      light = min(light, 0.34 + 0.66 * sat((hypot((x - a) / w, (z - b) / d) - 0.77) * 1.69));
    }
    return light;
  }
  const planks = (x, z) => abs(x - cx) - (!caldera && z < dock - 4.49 ? 0.51 : z < dock - 0.5 ? 1.5 : 2.5);
  // A continuous grade through shallow turquoise to deep pelagic blue.
  // Coarsen the mesh beyond the breakers and carry it past the camera.
  function axis(lo, hi) {
    const a = [];
    for (let u = lo - 32; u < lo; u += 2) a.push(u);
    for (let u = lo; u < hi; u += 0.125) a.push(u);
    for (let u = hi; u <= hi + 24; u += 2) a.push(u);
    return a;
  }
  const xs = axis(-1, 2 * cx + 1),
    zs = axis(-2, dock + 3);
  for (let j = 0; j < zs.length; j++)
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i],
        z = zs[j],
        u = abs(x - cx),
        g = grain(x, z),
        s = coast(x, z),
        lake = pool(x, z);
      const edge = min(s, lake);
      const m = 0.5 + 0.24 * grain(x * 0.59, z * 0.66) + 0.15 * g + 0.11 * grain(x * 3, z * 3);
      let c,
        y = tide * sat(1 - edge * 1.94),
        l = shade(x, z) * (0.88 + 0.23 * m + 0.09 * rand());
      if (edge < 0) {
        l = 1 + (l - 1) * sat(1 + edge * 0.19);
        c = blend(0x14548e, 0x20a5b0, 1 + s / 6 + 0.36 * (m - 0.5));
        c = blend(c, 0x73e5c7, 1 + s / 1.78 + 0.14 * g);
        if (lake < 0) c = blend(0x176077, 0x64dcc1, 1 + lake);
        if (z > dock - 5.1 && z < dock + 4.55) l *= 0.57 + 0.43 * sat(planks(x, z) + 0.27);
        l *= 1 + 0.25 * sin(2 * x + g + z * 11) * sat(1 + edge * 0.27);
      } else if (caldera) {
        c = blend(0xb27053, 0xffdb91, m + 0.32 * sat(2 - u));
        c = blend(0x413447, c, sat(edge * 1.65));
        if (z < 10.95 && z > 8.5) {
          const dark = sat(max(u - 1.05, (z - 9.58) * 0.78));
          c = blend(0x0d0b1b, c, dark * dark);
          l *= 0.53 + 0.47 * dark;
        }
      } else {
        const t = triangle(x, z) + 0.037 * g;
        c = blend(0x297563, 0x99c345, m + 0.16 * g);
        c = blend(c, blend(0xacd450, 0xf4ec8a, m), sat(t * 10 + 0.53));
        c = blend(0x956148, c, min(edge * 1.4, (17.43 - z + 0.17 * g) * 2));
      }
      // The intertidal band picks up the cool reflected colour of the sea.
      if (edge > -0.16 && edge < 0.51) {
        const wet = sat((edge + 0.16) / 0.24);
        c = blend(c, blend(0x82e3cb, 0x385457, wet), min(1, (edge + 0.16) * 9, (0.51 - edge) * 3.5));
      }
      const k = point(x, y, z, c, l);
      if (i && j) faces.push(k - xs.length - 1, k - 1, k, k - xs.length - 1, k, k - xs.length);
    }
  flush("Tidal shelf", 1);

  function fleck(x, y, z, w, d, c, h = 0) {
    const a = point(x - w, y, z, c, 0.69);
    point(x, y, z + d, c, 0.85);
    point(x + w, y, z - 0.13 * d, c);
    point(x + 0.26 * w, y, z - d, c);
    point(x, y + h, z, c, 1.2);
    faces.push(a, a + 1, a + 4, a + 1, a + 2, a + 4, a + 2, a + 3, a + 4, a + 3, a, a + 4);
  }
  function tuft(x, z, h, flower, y = 0) {
    const tint = caldera ? 0x88ad55 : 0x83be42;
    for (let i = 0; i < 6; i++) {
      const a = rand() * 6.28,
        r = h * range(0.38, 1.08),
        w = r * 0.18;
      const b = point(x - w * sin(a), y, z + w * cos(a), 0x215439);
      point(x + w * sin(a), y, z - w * cos(a), 0x346445);
      point(x + r * 0.47 * cos(a), y + r * 0.57, z + r * 0.47 * sin(a), tint);
      point(x + r * cos(a) + 0.04, y + r * range(0.6, 1.21), z + r * sin(a), blend(tint, 0xe3eb71, rand()));
      faces.push(b, b + 2, b + 1, b, b + 3, b + 2, b + 1, b + 2, b + 3);
      if (flower && i % 2 === 0)
        fleck(
          x + r * 0.47 * cos(a),
          y + r * 0.57,
          z + r * 0.47 * sin(a),
          0.055,
          0.052,
          i === 0 ? 0xffaa34 : 0xfff4cb,
          0.033,
        );
    }
  }
  for (let i = 0; i < cx * 1050; i++) {
    const x = rand() * 2 * cx,
      z = rand() * (dock + 5),
      e = min(coast(x, z), pool(x, z));
    const t = triangle(x, z),
      g = grain(x, z),
      a = rand();
    if (e < 0) {
      if (e < -0.4 && e > -3.6 && g > 0.18 && a < 0.13) {
        // Narrow trailing ripples, broken into several shorter wavelets.
        for (let j = 0; j < 4; j++) {
          const X = x + 0.14 * j,
            Z = z + 0.027 * sin(j * 1.8 + x * 3) + 0.013 * j;
          if (coast(X, Z) < -0.11)
            fleck(
              X,
              tide + 0.005,
              Z,
              range(0.065, 0.154),
              range(0.007, 0.022),
              blend(0x409db9, 0x79e0cd, rand()),
            );
        }
      }
      if (a < 0.019 || (e > -0.38 && a < 0.57))
        fleck(
          x,
          tide + 0.008,
          z,
          range(0.04, 0.29),
          range(0.009, 0.044),
          blend(0x46cbbc, 0xeaffef, rand() + e * 0.12),
        );
      continue;
    }
    if (caldera && abs(x - cx) < 1 && z > 8 && z < 10.42) continue;
    if (e < 0.55 || (z > dock - 7.5 && planks(x, z) < 0.1)) continue;
    const l = shade(x, z);
    if (l < 0.39) continue;
    if (caldera || z > 17) {
      if (a < 0.17) {
        const r = range(0.012, 0.062) * (1.36 - l * 0.51);
        fleck(x, 0.005, z, r, r * 0.64, blend(0x855048, 0xffe4aa, rand()).multiplyScalar(l), r * 0.32);
      }
      if (l < 0.95 && a < 0.09 && abs(x - cx) > 1.46) tuft(x, z, range(0.12, 0.38), a < 0.04);
    } else if (t < 0 && (a < 0.31 + g * 0.27 || (t > -0.39 && a < 0.65))) {
      tuft(x, z, range(0.063, 0.19) * (l < 0.92 ? 1.87 : 1), a < 0.052 && g > 0.05);
    } else if (a < 0.16) {
      const c = t > 0 ? blend(0x95c044, 0xfff692, rand()) : blend(0x31774a, 0xbad744, rand());
      fleck(x, 0.005, z, range(0.02, 0.071), 0.022, c.multiplyScalar(l), 0.018);
    }
  }
  if (!caldera) {
    // Wind-combed seed heads running across the darker outer sward.
    for (let i = 0; i < 1800; i++) {
      const x = rand() * 24 + 3,
        z = rand() * 11 + 5.85;
      if (z > 16.39 || coast(x, z) < 1 || triangle(x, z) > 0.12 || shade(x, z) < 0.6) continue;
      const c = blend(0x65aa46, 0xeceb6c, 0.43 + 0.41 * grain(x, z));
      const h = range(0.052, 0.14),
        dx = h * (1 + 0.55 * sin(z * 3 + x));
      const k = point(x, 0, z, 0x337342);
      point(x + 0.043, 0.014, z + 0.034, c, 0.72);
      point(x + dx, h, z - 0.037, c, 1.1);
      faces.push(k, k + 1, k + 2);
    }
  }
  // Scatter shingle along the cut bank, following the uneven waterline.
  for (let i = 0; i < 140; i++) {
    const x = range(2.6, 2 * cx - 2.6),
      z = dock - 4.5 + range(-0.59, 0.57);
    if (abs(x - cx) < 1.79 || shade(x, z) < 0.42) continue;
    const e = coast(x, z),
      y = tide * sat(1 - e * 1.94);
    const r = range(0.048, 0.24);
    if (e < -0.28 || e > 0.39) continue;
    const c = blend(0x315461, 0xbe946e, rand() * 0.66 + e);
    const k = pos.length / 3;
    for (let j = 0; j < 7; j++) {
      const a = (2 * PI * j) / 7;
      point(x + r * cos(a), y - 0.092, z + r * 0.74 * sin(a), 0x244658);
    }
    for (let j = 0; j < 7; j++) {
      const a = (2 * PI * j) / 7;
      point(x + r * 0.82 * cos(a), y + r * range(0.38, 0.75), z + r * 0.56 * sin(a), c, range(0.68, 1.18));
    }
    join(k, k + 7, 7);
    for (let j = 1; j < 6; j++) faces.push(k + 7, k + 8 + j, k + 7 + j);
  }
  flush("Sea pinks and wrack");

  // Weathered planks and end grain. Keep the boarding gap at the ROM exit.
  for (let z = dock - 7; z <= dock; z++) {
    if (at(cx, z)?.kind !== "pier") continue;
    const w = -planks(cx, z);
    for (let i = 0; i < 4; i++) {
      const b = z - 0.5 + i / 4,
        c = blend(0xa4775a, 0xc69973, rand());
      let prev;
      for (const [v, y, l] of [
        [0, -0.33, 0.29],
        [0, 0.003, 0.61],
        [0.03, 0.012, 1.12],
        [0.208, 0.012, 0.94],
        [0.25, 0.003, 0.64],
        [0.25, -0.33, 0.36],
      ]) {
        const k = pos.length / 3;
        for (const u of [-w, -w + 0.05, w - 0.05, w])
          point(cx + u, y, b + v, c, l * (abs(u) === w ? 0.72 : 1));
        if (prev !== undefined)
          for (let j = 0; j < 3; j++)
            faces.push(prev + j, k + j, k + j + 1, prev + j, k + j + 1, prev + j + 1);
        prev = k;
      }
      for (const s of [-1, 1]) fleck(cx + s * (w - 0.113), 0.015, b + 0.106, 0.024, 0.026, 0x664034, 0.007);
    }
    if (z < dock && z >= dock - 4 && z % 2 === 0)
      for (const s of [-1, 1]) {
        const x = cx + s * (w + 0.039);
        for (const [y, r, c] of [
          [-0.39, 0.124, 0x26424b],
          [0.15, 0.11, 0x824331],
          [0.19, 0.119, 0xba926d],
          [0.24, 0.119, 0xb68354],
          [0.26, 0.105, 0x804533],
          [0.34, 0.108, 0xa37250],
          [0.355, 0.092, 0xd7ac7b],
        ]) {
          const k = pos.length / 3;
          for (let j = 0; j < 10; j++) point(x + r * cos((j * PI) / 5), y, z + r * sin((j * PI) / 5), c);
          if (y > 0) join(k - 10, k, 10);
          if (y === 0.355) for (let j = 1; j < 9; j++) faces.push(k, k + j + 1, k + j);
        }
      }
  }
  // Recessed boarding well and cambered timber on the existing ferry.
  const deck = dock + 0.5;
  function panel(x, z, w, d, y, c) {
    const k = point(x, y, z, c, 0.91);
    point(x, y, z + d, c, 0.78);
    point(x + w, y, z + d, c, 0.87);
    point(x + w, y, z, c);
    faces.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  panel(cx - 2.48, deck, 4.96, 1, 0, 0x344d54);
  for (let i = 0; i < 14; i++) {
    const z = deck + 1.11 + i * 0.196;
    const w = i === 13 ? 2.94 : 3.29;
    panel(cx - w, z, w * 2, 0.181, 0.352, blend(0xb46b43, 0xf2b66a, rand()));
    for (let j = 0; j < 16; j++) {
      const x = range(-w + 0.55, w - 0.55);
      fleck(
        cx + x,
        0.355,
        z + range(0.032, 0.153),
        range(0.08, 0.54),
        0.01,
        blend(0xb5774f, 0xeda966, rand()),
      );
    }
    for (const side of [-1, 1]) fleck(cx + side * (w - 0.15), 0.358, z + 0.09, 0.026, 0.023, 0x744133, 0.006);
  }
  for (const s of [-1, 1]) {
    const x = cx + s * 2.94;
    panel(x - 0.29, deck + 0.24, 0.58, 0.65, 0.353, 0x8f513b);
    for (let j = 0; j < 4; j++) panel(x - 0.24, deck + 0.27 + 0.15 * j, 0.48, 0.115, 0.36, 0xe9ab66);
  }
  flush("Ferry causeway");
}
