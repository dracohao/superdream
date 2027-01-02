// Rustboro • Devon Corporation. All distances in cartridge tiles.
// The metal field pipeline takes linear RGB and normals. Narrow highlight bands
// on turned edges and a cooler underside keep the alloy legible in shadow.
export const paint = {
  ink: 0x202b43,
  deep: 0x173952,
  petrol: 0x145461,
  teal: 0x19877e,
  jade: 0x33b69a,
  ice: 0xacfff1,
  mint: 0x71e1c7,
  iron: 0x465b72,
  steel: 0x839bac,
  silver: 0xc8d9dc,
  white: 0xfffae6,
  brass: 0xad6431,
  gold: 0xefa949,
  straw: 0xffda82,
  ivory: 0xffeac1,
  walnut: 0x542c35,
  cherry: 0x883f32,
  oak: 0xc06a38,
  honey: 0xe9984c,
  wine: 0x832d42,
  red: 0xc73b36,
  coral: 0xff6539,
  lemon: 0xffdf54,
};
const {
  ink,
  deep,
  petrol,
  teal,
  jade,
  ice,
  mint,
  iron,
  steel,
  silver,
  white,
  brass,
  gold,
  straw,
  ivory,
  walnut,
  cherry,
  oak,
  honey,
  wine,
  red,
  coral,
  lemon,
} = paint;
const { sin, cos, abs, floor, PI, exp, min, max, hypot } = Math;
const half = PI / 2,
  tau = 2 * PI;
const both = [-1, 1];
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));

export function devon({ T, root, map, random }, level) {
  const pick = (list) => list[floor(random() * list.length)];
  const colors = new Map();
  function rgb(c) {
    if (c.isColor) return c;
    if (!colors.has(c)) colors.set(c, new T.Color(c));
    return colors.get(c);
  }
  const tint = (c, k) => rgb(c).clone().multiplyScalar(k);
  const mix = (a, b, k) => rgb(a).clone().lerp(rgb(b), k);
  const bins = new Map();
  let bin,
    origin = new T.Vector3(),
    rot = new T.Quaternion();
  const p = new T.Vector3(),
    n = new T.Vector3();
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0) {
    const o = origin,
      q = rot;
    origin = new T.Vector3(x, y, z).applyQuaternion(q).add(o);
    rot = q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, "YXZ")));
    draw();
    origin = o;
    rot = q;
  }
  const top = (x, y, z, draw, yaw = 0) => at(x, y, z, draw, yaw, -half);
  // Select a cell once per surface. Keep continuous normals across its seams.
  function cell(x, y, z) {
    p.set(x, y, z).applyQuaternion(rot).add(origin);
    const id = floor((p.x + 0.5) / 5) + 32 * floor((p.z + 0.5) / 5);
    if (!bins.has(id)) bins.set(id, { v: [], n: [], c: [], i: [] });
    bin = bins.get(id);
  }
  function point(x, y, z, nx, ny, nz, c, k = 1) {
    const i = bin.v.length / 3;
    p.set(x, y, z).applyQuaternion(rot).add(origin);
    n.set(nx, ny, nz).normalize().applyQuaternion(rot);
    const col = rgb(c);
    let a = k * (0.94 + 0.06 * n.y),
      glint = 0;
    if (c === steel || c === silver || c === iron) {
      // Broad reflected bands on the turned steel. Keep a pale line on
      // the return even where the sun misses a handle or a bezel.
      const angle = n.x * 0.63 + n.y * 0.46 + n.z * 0.629;
      glint = 0.49 * max(0, angle) ** 10 + 0.19 * max(0, -n.x) ** 14;
      a *= 0.81 + 0.19 * n.y + 0.14 * cos(n.x * 9);
    }
    bin.v.push(p.x, p.y, p.z);
    bin.n.push(n.x, n.y, n.z);
    bin.c.push(col.r * a + 0.85 * glint, col.g * a + glint, col.b * (0.09 + 0.91 * a) + 1.18 * glint);
    return i;
  }
  function finish() {
    const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
    for (const [id, b] of bins) {
      const g = new T.BufferGeometry();
      for (const [name, data] of [
        ["position", b.v],
        ["normal", b.n],
        ["color", b.c],
      ])
        g.setAttribute(name, new T.Float32BufferAttribute(data, 3));
      g.setIndex(b.i);
      const mesh = new T.Mesh(g, material);
      mesh.name = "Devon " + level + "F • " + id;
      mesh.castShadow = mesh.receiveShadow = true;
      root.add(mesh);
    }
  }
  const quad = (a, b, c, d) => bin.i.push(a, b, c, a, c, d);
  function strip(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(a[i], a[j], b[j], b[i]);
    }
  }
  function fan(center, row, flip = false) {
    for (let i = 0; i < row.length; i++) {
      const a = row[i],
        b = row[(i + 1) % row.length];
      if (flip) bin.i.push(center, b, a);
      else bin.i.push(center, a, b);
    }
  }
  // Rounded rectangle, with separate tangent vertices at the starts of the flats.
  function loop(w, d, r, steps) {
    r = min(w * 0.48, d * 0.48, r);
    const a = [];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= steps; j++) {
        const u = half * (i + j / steps),
          s = sin(u),
          c = cos(u);
        a.push([
          (i < 2 ? 1 : -1) * (w / 2 - r) + s * r,
          (i === 0 || i === 3 ? 1 : -1) * (d / 2 - r) + c * r,
          s,
          c,
        ]);
      }
    return a;
  }
  function slab(c, x, y, z, w, h, d, r = 0.055, bevel = 0.028) {
    cell(x, y, z);
    const line = loop(w, d, r, r > 0.27 ? 5 : r > 0.08 ? 3 : 1);
    const b = min(h * 0.38, r * 0.74, w * 0.28, d * 0.28, bevel);
    const layer = (v, t, ny, k) =>
      line.map(([u, f, s, q]) =>
        point(x + u - s * t, y + v, z + f - q * t, ny ? 0 : s, ny, ny ? 0 : q, c, k),
      );
    const a = layer(-h / 2, b, -1, 0.58),
      l = layer(b - h / 2, 0, 0, 0.72);
    const m = layer(h / 2 - b, 0, 0, 1),
      hi = layer(h / 2, b, 1, 1.13);
    strip(a, l);
    strip(l, m);
    strip(m, hi);
    fan(point(x, y - h / 2, z, 0, -1, 0, c, 0.58), a, true);
    fan(point(x, y + h / 2, z, 0, 1, 0, c, 1.01), hi);
  }
  const panel = (c, x, y, z, w, h, d, r) => at(x, y, z, () => slab(c, 0, 0, 0, w, d, h, r), 0, half);
  function rim(c, x, y, z, w, d, r, t) {
    cell(x, y, z);
    const line = loop(w, d, r, 4);
    const row = (f, k) => line.map(([u, v, s, q]) => point(x + u - s * f, y, z + v - q * f, 0, 1, 0, c, k));
    strip(row(0, 0.84), row(t, 1.13));
  }
  // A radial profile is a list of [height, radius, colour of band below].
  function turn(x, y, z, rows, count = 14) {
    cell(x, y, z);
    const dirs = seq(count, (i) => [sin((i * tau) / count), cos((i * tau) / count)]);
    for (let j = 1; j < rows.length; j++) {
      const [a, r] = rows[j - 1],
        [b, s, c] = rows[j];
      const row = (h, t, k) =>
        dirs.map(([u, v]) => point(x + u * t, y + h, z + v * t, u * (b - a), r - s, v * (b - a), c, k));
      strip(row(a, r, 0.84), row(b, s, 1.06));
    }
    for (const lower of [false, true]) {
      const [h, r, c] = lower ? rows[0] : rows.at(-1),
        sign = lower ? -1 : 1,
        col = c ?? rows[1][2];
      fan(
        point(x, y + h, z, 0, sign, 0, col),
        dirs.map(([u, v]) => point(x + u * r, y + h, z + v * r, 0, sign, 0, col)),
        lower,
      );
    }
  }
  const drum = (c, x, y, z, r, h, count = 12) =>
    turn(
      x,
      y,
      z,
      [
        [-h / 2, r],
        [h / 2, r, c],
      ],
      count,
    );
  function rod(c, a, b, r, count = 7) {
    const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
      h = dir.length();
    const q = rot,
      o = origin;
    origin = new T.Vector3(...a).applyQuaternion(q).add(o);
    rot = q.clone().multiply(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()));
    drum(c, 0, h / 2, 0, r, h, count);
    origin = o;
    rot = q;
  }
  function orb(c, x, y, z, w, h = w, d = w, count = 10) {
    cell(x, y, z);
    const stacks = max(4, Math.ceil(count * 0.55));
    let prev;
    for (let i = 1; i < stacks; i++) {
      const a = (i * PI) / stacks - half,
        v = sin(a);
      const row = seq(count, (j) => {
        const u = sin((tau * j) / count) * cos(a),
          q = cos((tau * j) / count) * cos(a);
        return point(x + u * w, y + v * h, z + q * d, u / w, v / h, q / d, c, 0.9 + 0.24 * v);
      });
      if (prev) strip(prev, row);
      else fan(point(x, y - h, z, 0, -1, 0, c, 0.59), row, true);
      prev = row;
    }
    fan(point(x, y + h, z, 0, 1, 0, c, 1.17), prev);
  }
  // Thin graphic work is solid coloured geometry in a local XY plane.
  function art(c, points, z = 0) {
    cell(points[0][0], points[0][1], z);
    const idx = points.map(([x, y], i) => point(x, y, z, 0, 0, 1, Array.isArray(c) ? c[i] : c));
    const tris = T.ShapeUtils.triangulateShape(
      points.map(([x, y]) => new T.Vector2(x, y)),
      [],
    );
    for (const [i, j, k] of tris) bin.i.push(idx[i], idx[j], idx[k]);
  }
  function rect(c, x, y, z, w, h, r = 0) {
    cell(x, y, z);
    if (r) {
      const a = loop(w, h, r, r > 0.15 ? 5 : 2).map(([u, v]) => point(x + u, y - v, z, 0, 0, 1, c));
      fan(point(x, y, z, 0, 0, 1, c), a);
    } else {
      const i = point(x - w / 2, y - h / 2, z, 0, 0, 1, c);
      point(x + w / 2, y - h / 2, z, 0, 0, 1, c);
      point(x + w / 2, y + h / 2, z, 0, 0, 1, c);
      point(x - w / 2, y + h / 2, z, 0, 0, 1, c);
      quad(i, i + 1, i + 2, i + 3);
    }
  }
  function arc(c, x, y, z, r, t = r, start = 0, end = tau, count = 24) {
    cell(x, y, z);
    if (r < 0.024) count = min(count, 8);
    else if (r < 0.055) count = min(count, 12);
    const solid = t >= r,
      mid = solid && point(x, y, z, 0, 0, 1, c);
    let prev;
    for (let i = 0; i <= count; i++) {
      const a = start + ((end - start) * i) / count,
        u = cos(a),
        v = sin(a);
      const k = point(x + r * u, y + r * v, z, 0, 0, 1, c);
      if (!solid) point(x + (r - t) * u, y + (r - t) * v, z, 0, 0, 1, c);
      if (i) {
        if (solid) bin.i.push(mid, prev, k);
        else quad(prev, k, k + 1, prev + 1);
      }
      prev = k;
    }
  }
  function stroke(c, points, t, z = 0) {
    cell(points[0][0], points[0][1], z);
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [a, b] = points[i],
        dx = a - x,
        dy = b - y;
      const s = (t * 0.5) / hypot(dx, dy),
        u = dy * s,
        v = -dx * s;
      const k = point(x + u, y + v, z, 0, 0, 1, c);
      point(a + u, b + v, z, 0, 0, 1, c);
      point(a - u, b - v, z, 0, 0, 1, c);
      point(x - u, y - v, z, 0, 0, 1, c);
      quad(k, k + 1, k + 2, k + 3);
    }
  }
  function label(word, x, y, z, h, c) {
    const paths = {
      D: [
        [
          [0, 0],
          [0, 1],
          [0.36, 1],
          [0.62, 0.86],
          [0.74, 0.61],
          [0.74, 0.39],
          [0.62, 0.14],
          [0.36, 0],
          [0, 0],
        ],
      ],
      E: [
        [
          [0.7, 1],
          [0, 1],
          [0, 0],
          [0.7, 0],
        ],
        [
          [0, 0.52],
          [0.55, 0.52],
        ],
      ],
      V: [
        [
          [-0.05, 1],
          [0.34, 0],
          [0.41, 0],
          [0.81, 1],
        ],
      ],
      O: [
        [
          [0.25, 0],
          [0.04, 0.16],
          [0, 0.42],
          [0, 0.65],
          [0.08, 0.88],
          [0.27, 1],
          [0.53, 1],
          [0.73, 0.85],
          [0.77, 0.53],
          [0.74, 0.2],
          [0.56, 0],
          [0.25, 0],
        ],
      ],
      N: [
        [
          [0, 0],
          [0, 1],
          [0.76, 0],
          [0.76, 1],
        ],
      ],
      F: [
        [
          [0, 0],
          [0, 1],
          [0.72, 1],
        ],
        [
          [0, 0.52],
          [0.58, 0.52],
        ],
      ],
      1: [
        [
          [0.1, 0.78],
          [0.42, 1],
          [0.42, 0],
        ],
        [
          [0.08, 0],
          [0.74, 0],
        ],
      ],
      2: [
        [
          [0.02, 0.76],
          [0.17, 0.97],
          [0.5, 1],
          [0.71, 0.85],
          [0.69, 0.64],
          [0.04, 0.05],
          [0.04, 0],
          [0.76, 0],
        ],
      ],
      3: [
        [
          [0, 0.94],
          [0.55, 1],
          [0.72, 0.83],
          [0.67, 0.63],
          [0.4, 0.53],
          [0.69, 0.39],
          [0.72, 0.18],
          [0.53, 0],
          [0, 0.06],
        ],
        [
          [0.24, 0.53],
          [0.44, 0.53],
        ],
      ],
    };
    Array.from(word).forEach((ch, i) => {
      for (const line of paths[ch]) {
        const pts = line.map(([u, v]) => [
          x + (u - 0.38 + (i - (word.length - 1) * 0.5) * 1.12) * h,
          y + (v - 0.5) * h,
        ]);
        stroke(c, pts, h * 0.16, z);
        for (const [a, b] of pts) arc(c, a, b, z, 0.08 * h, h, 0, tau, 6);
      }
    });
  }
  function seal(x, y, z, r) {
    arc(brass, x, y, z, r);
    arc(straw, x, y, z + 0.006, r * 0.935);
    arc(petrol, x, y, z + 0.012, r * 0.825);
    for (let i = 0; i < 16; i++)
      at(
        x,
        y,
        z + 0.018,
        () => {
          art(i % 2 ? gold : straw, [
            [-0.056 * r, 0.64 * r],
            [0, 0.79 * r],
            [0.056 * r, 0.64 * r],
          ]);
        },
        0,
        0,
        (i * tau) / 16,
      );
    label("D", x, y, z + 0.023, r * 0.83, ivory);
  }

  function crystal(c, x, y, z, r, h, lean = 0, yaw = 0) {
    at(
      x,
      y,
      z,
      () => {
        const ring = seq(6, (i) => [r * sin((i * tau) / 6), r * cos((i * tau) / 6)]);
        cell(0, 0, 0);
        for (let i = 0; i < 6; i++) {
          const [a, b] = ring[i],
            [u, v] = ring[(i + 1) % 6],
            nx = b - v,
            nz = u - a;
          const f = [1.17, 0.86, 0.69, 1, 0.76, 0.55][i];
          const k = point(a * 0.78, 0, b * 0.78, nx, -0.13 * r, nz, c, f * 0.44);
          point(u * 0.78, 0, v * 0.78, nx, -0.13 * r, nz, c, f * 0.44);
          point(u, h * 0.69, v, nx, -0.13 * r, nz, c, f * 1.5);
          point(a, h * 0.69, b, nx, -0.13 * r, nz, c, f * 1.5);
          quad(k, k + 1, k + 2, k + 3);
          const col = mix(c, white, i === 0 ? 0.7 : 0.22);
          point(a, h * 0.69, b, nx, (0.866 * r * r) / (h * 0.31), nz, col, f);
          point(u, h * 0.69, v, nx, (0.866 * r * r) / (h * 0.31), nz, col, f);
          point(0, h, 0, nx, (0.866 * r * r) / (h * 0.31), nz, col, 1.57);
          bin.i.push(k + 4, k + 5, k + 6);
        }
      },
      yaw,
      0,
      lean,
    );
  }
  // Pointed leaves bow out from the pot, folding along their central vein.
  function leaf(c, x, y, z, angle, reach, h, w, droop) {
    at(
      x,
      y,
      z,
      () => {
        cell(0, 0, 0);
        for (const s of both) {
          let prev;
          for (let i = 0; i < 5; i++) {
            const f = i / 4,
              a = w * sin(f * PI) ** 0.75,
              u = f ** 1.5 * reach;
            const v = f * h + sin(f * PI) * droop,
              slope = h + PI * cos(f * PI) * droop;
            const dz = max(0.012, 1.5 * Math.sqrt(f) * reach);
            const k = point(0, v, u, 0, dz, -slope, mix(c, 0xdcf963, 0.22), 0.68 + 0.58 * f);
            if (i > 0 && i < 4)
              point(
                s * a,
                v - 0.21 * a,
                u + 0.16 * a,
                s * (0.16 * slope + 0.21 * dz),
                dz,
                -slope,
                c,
                0.57 + 0.7 * f,
              );
            if (i === 1) bin.i.push(prev, s > 0 ? k : k + 1, s > 0 ? k + 1 : k);
            else if (i === 4) bin.i.push(prev, s > 0 ? k : prev + 1, s > 0 ? prev + 1 : k);
            else if (i > 1) {
              if (s > 0) quad(prev, k, k + 1, prev + 1);
              else quad(prev, prev + 1, k + 1, k);
            }
            prev = k;
          }
        }
      },
      angle,
    );
  }
  function plant(x, y, z, s = 1, bloom = false) {
    turn(x, y, z, [
      [0, 0.21 * s],
      [0.06 * s, 0.23 * s, brass],
      [0.09 * s, 0.235 * s, gold],
      [0.42 * s, 0.3 * s, teal],
      [0.45 * s, 0.318 * s, petrol],
      [0.51 * s, 0.31 * s, straw],
      [0.515 * s, 0.268 * s, walnut],
    ]);
    for (let i = 0; i < 22; i++) {
      const f = i / 22,
        a = i * 2.4,
        k = s * (0.78 + random() * 0.22);
      leaf(
        pick([0x28844b, 0x50ae4c, 0x77bf44, 0x159072, 0x489632]),
        x,
        y + 0.49 * s,
        z,
        a,
        (0.63 - 0.45 * f) * k,
        (0.12 + 1.17 * f) * k,
        (0.085 + random() * 0.072) * s,
        0.34 * k,
      );
    }
    if (bloom)
      for (let i = 0; i < 5; i++) {
        const a = i * 2.49,
          u = x + 0.33 * s * cos(a),
          v = z + 0.27 * s * sin(a),
          h = y + s * (0.84 + random() * 0.6);
        rod(0x599443, [x, y + 0.52 * s, z], [u, h, v], 0.017 * s);
        at(
          u,
          h,
          v,
          () => {
            for (let j = 0; j < 5; j++) {
              const t = (j * tau) / 5;
              orb(
                i % 2 ? ivory : coral,
                cos(t) * 0.072 * s,
                sin(t) * 0.072 * s,
                0,
                0.066 * s,
                0.069 * s,
                0.043 * s,
                6,
              );
            }
            orb(lemon, 0, 0, 0.04 * s, 0.054 * s, 0.054 * s, 0.054 * s, 6);
          },
          a * 0.27,
          -0.81,
        );
      }
  }
  // Open-sided vitrines use light catches at the arrises, keeping the
  // specimens visible from above without blending or a transparent pass.
  function vitrine(x, z, back, display) {
    at(x, 0, z, () => {
      turn(
        0,
        0,
        0,
        [
          [0, 0.35],
          [0.06, 0.42, ink],
          [0.13, 0.43, brass],
          [0.16, 0.392, straw],
          [0.44, 0.39, petrol],
          [0.48, 0.42, teal],
          [0.53, 0.44, gold],
          [0.58, 0.41, ivory],
          [0.589, 0.36, deep],
        ],
        10,
      );
      panel(brass, 0, 0.326, 0.391, 0.44, 0.177, 0.035, 0.032);
      rect(straw, 0, 0.33, 0.412, 0.38, 0.134, 0.018);
      for (const y of [0.31, 0.35]) rect(walnut, 0, y, 0.42, y === 0.35 ? 0.28 : 0.18, 0.015);
      for (const s of both) {
        rod(silver, [s * 0.32, 0.58, -0.2], [s * 0.29, 1.26, -0.2], 0.027);
        rod(ice, [s * 0.345, 0.59, 0.12], [s * 0.345, 1.12, 0.12], 0.012);
        rod(white, [s * 0.345, 1.12, 0.12], [s * 0.29, 1.26, -0.2], 0.014);
      }
      for (const s of both) {
        rod(silver, [s * 0.345, 0.59, 0.12], [s * 0.208, 0.591, 0.305], 0.014);
        rod(ice, [s * 0.208, 0.591, 0.305], [s * 0.208, 1.064, 0.305], 0.009);
        rod(ice, [s * 0.208, 1.064, 0.305], [s * 0.345, 1.12, 0.12], 0.011);
      }
      rod(white, [-0.208, 1.064, 0.305], [0.208, 1.064, 0.305], 0.009);
      panel(iron, 0, 0.92, -0.245, 0.67, 0.74, 0.079, 0.13);
      rect(back, 0, 0.924, -0.2, 0.58, 0.643, 0.089);
      slab(silver, 0, 1.26, -0.226, 0.71, 0.077, 0.17, 0.07);
      rect(ice, 0, 1.26, -0.133, 0.45, 0.035);
      display();
      for (const x of [-0.245, 0.19]) {
        const y = x < 0 ? 0.81 : 1.05;
        stroke(
          ice,
          [
            [x - 0.06, y],
            [x + 0.04, y + 0.16],
          ],
          0.018,
          0.28,
        );
        stroke(
          white,
          [
            [x - 0.017, y - 0.02],
            [x + 0.033, y + 0.06],
          ],
          0.011,
          0.28,
        );
      }
    });
  }

  // Rustboro and the terraced slopes seen beyond the leaded windows.
  function windowBay(x, z, w, h = 1.86) {
    const y = 1.84;
    at(x, y, z, () => {
      panel(walnut, 0, 0, 0, w + 0.2, h + 0.17, 0.15, 0.16);
      panel(gold, 0, 0, 0.079, w + 0.064, h + 0.065, 0.06, 0.118);
      art(
        [0xffe6a3, 0xffe6a3, 0x67d5df, 0x67bce0],
        [
          [-w / 2, -h / 2],
          [w / 2, -h / 2],
          [w / 2, h / 2],
          [-w / 2, h / 2],
        ],
        0.112,
      );
      if (x > 7 && x < 14) arc(0xfff3b0, w * 0.198, h * 0.195, 0.116, min(0.24, w * 0.139));
      for (let i = 0; i < 5; i++) {
        const a = (random() - 0.5) * w * 0.69,
          b = (0.07 + random() * 0.24) * h;
        rect(0xfff7da, a, b, 0.12, w * (0.08 + 0.17 * random()), 0.045 + random() * 0.058, 0.035);
      }
      for (let i = 0; i < 3; i++) {
        const pts = [
          [-w * 0.5, -h * 0.5],
          [w * 0.5, -h * 0.5],
        ];
        const count = Math.ceil(w * 3);
        for (let j = count; j >= 0; j--) {
          const u = j / count;
          pts.push([(u - 0.5) * w, h * (0.1 - i * 0.168 - 0.19 * random() + 0.055 * cos(x + u * 8))]);
        }
        art([0x71a6b6, 0x47868b, 0x2a756a][i], pts, 0.125 + i * 0.005);
      }
      // Nearby crowns and copper rooftops break the ridge line at the edges of town.
      for (let i = 0; i < 6; i++) {
        const r = (0.067 + random() * 0.064) * min(1, w * 0.68),
          u = (random() - 0.5) * (w - 2 * r);
        arc(i % 2 ? 0x609c51 : 0x429266, u, -h * (0.4 + random() * 0.042), 0.136, r);
      }
      if (w > 1.6) {
        const a = x < 7 ? -0.244 * w : 0.18 * w;
        rect(0xffdb91, a, -h * 0.426, 0.137, 0.325, 0.24);
        art(
          0xbd6940,
          [
            [a - 0.227, -h * 0.37],
            [a, -h * 0.269],
            [a + 0.227, -h * 0.37],
          ],
          0.138,
        );
        for (const s of both) rect(petrol, a + 0.077 * s, -h * 0.425, 0.14, 0.062, 0.112);
      }
      const bays = max(1, Math.round(w / 1.28));
      for (let i = 0; i < bays; i++) {
        const dx = w / bays,
          u = (i + 0.5) * dx - w / 2;
        for (let j = 0; j < 2; j++) {
          const v = u - 0.32 * dx + j * 0.14 * dx;
          stroke(
            0xb8ecdc,
            [
              [v, -0.12 * h],
              [v + dx * 0.28, h * 0.26],
            ],
            j ? 0.026 : 0.069,
            0.144,
          );
        }
        if (i) panel(brass, u - dx / 2, 0, 0.154, 0.064, h, 0.07, 0.02);
      }
      panel(0xe2a153, 0, h * 0.266, 0.158, w, 0.048, 0.06, 0.019);
      slab(oak, 0, -h / 2 - 0.026, 0.102, w + 0.29, 0.12, 0.365, 0.056);
      slab(ivory, 0, -h / 2 + 0.034, 0.109, w + 0.33, 0.048, 0.391, 0.056);
    });
  }
  function lamp(x, z) {
    panel(brass, x, 1.87, z, 0.2, 0.96, 0.135, 0.085);
    turn(
      x,
      1.46,
      z + 0.12,
      [
        [0, 0.044],
        [0.09, 0.125, gold],
        [0.15, 0.137, brass],
        [0.25, 0.143, ivory],
        [0.68, 0.111, 0xfff490],
        [0.73, 0.154, gold],
        [0.835, 0.051, brass],
      ],
      8,
    );
    for (const u of both)
      rod(gold, [x + u * 0.117, 1.61, z + 0.173], [x + u * 0.089, 2.16, z + 0.173], 0.017);
  }

  const lobby = level === 1,
    lab = level === 2;
  const gates = map.warps.filter((w) => w.z === 1);
  function stage() {
    // One stepped cutaway under the reception hall and its two deep alcoves.
    const plan = lobby
      ? [
          [-0.5, 3.41],
          [1.54, 3.41],
          [1.54, -0.64],
          [9.46, -0.64],
          [9.46, 3.41],
          [11.54, 3.41],
          [11.54, -0.64],
          [16.46, -0.64],
          [16.46, 3.41],
          [18.5, 3.41],
          [18.5, 8.5],
          [-0.5, 8.5],
        ]
      : [
          [-0.5, -0.99],
          [18.5, -0.99],
          [18.5, 8.5],
          [-0.5, 8.5],
        ];
    function edge(t) {
      return plan.map(([x, z], i) => {
        const [a, b] = plan[(i + plan.length - 1) % plan.length],
          [u, v] = plan[(i + 1) % plan.length];
        return [x + Math.sign(v - b) * t, z - Math.sign(u - a) * t];
      });
    }
    const rows = [
      [-0.82, 0.008, ink],
      [-0.62, 0.187, deep],
      [-0.55, 0.207, teal],
      [-0.48, 0.211, gold],
      [-0.42, 0.19, brass],
      [-0.21, 0.177, cherry],
      [-0.175, 0.23, oak],
      [-0.12, 0.223, honey],
      [-0.07, 0.189, straw],
      [-0.025, 0.16, walnut],
    ];
    for (let k = 1; k < rows.length; k++) {
      const [a, s] = rows[k - 1],
        [b, t, c] = rows[k],
        prev = edge(s),
        next = edge(t);
      for (let i = 0; i < plan.length; i++) {
        const j = (i + 1) % plan.length,
          [x, z] = prev[i],
          [u, v] = prev[j];
        cell(x, a, z);
        const nx = Math.sign(v - z),
          nz = Math.sign(x - u);
        const row = (p, y, f) => point(p[0], y, p[1], nx, (s - t) / (b - a), nz, c, f);
        quad(row(prev[i], a, 0.76), row(next[i], b, 1), row(next[j], b, 1), row(prev[j], a, 0.76));
      }
    }
    top(0, -0.025, 0, () =>
      art(
        walnut,
        edge(0.16).map(([x, z]) => [x, lobby ? -z : -max(0.487, z)]),
      ),
    );
    const bounds = [-36, -22, -14, -12, -11, -10, -8, -6, -4, -2, 0, 2, 4, 6, 8, 10, 11, 12, 14, 22, 36];
    cell(9, 0, 4);
    for (const [j, v] of bounds.entries())
      for (const [i, u] of bounds.entries()) {
        const d = hypot(max(0, abs(u) - 9.5), max(0, abs(v) - 4.4));
        const c = mix(0x15162b, 0x314359, exp(-0.27 * d));
        const k = point(u + 9, -0.84, v + 4, 0, 1, 0, c, 0.96 - 0.74 * exp(-d));
        if (i && j) quad(k - bounds.length - 1, k - 1, k, k - bounds.length);
      }
  }
  function carpet() {
    const obstacles = [];
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        if (map.solid(x, z)) obstacles.push([x, z]);
      }
    // Fine nap, oblique shafts of sunlight and soft grounding under fittings.
    const base = [0, 0xe18268, 0xd98975, 0xc76855][level];
    function dye(x, z) {
      let d = min(x + 0.5, 18.5 - x, 8.5 - z);
      for (const [u, v] of obstacles)
        if (abs(u - x) < 2 && abs(v - z) < 2)
          d = min(d, hypot(max(0, abs(u - x) - 0.405), max(0, abs(v - z) - 0.41)));
      const a = x + 0.54 * z,
        wash = max(0, sin(a * 1.31 + 0.27)) ** 4;
      const k = 0.89 + 0.065 * sin(0.67 * x - 0.81 * z) + 0.036 * cos(11 * x - 3 * z) + 0.099 * random();
      const shadow = 0.61 * exp(-d * 3.4);
      const c = mix(base, 0xffd18c, 0.27 * wash + 0.13 * max(0, sin(a * 2.77)) ** 6);
      return c.multiplyScalar(k * (1 - shadow)).lerp(rgb(wine), shadow * 0.38);
    }
    const spans = lobby
      ? [
          [0, 2, 4],
          [2, 10, 1],
          [10, 12, 4],
          [12, 14, 1],
          [14, 15, 0],
          [15, 17, 1],
          [17, 19, 4],
        ]
      : [[0, 19, 1]];
    for (const [l, r, t] of spans) {
      const w = (r - l) * 7;
      cell((r + l - 1) / 2, 0, (8 + t) / 2);
      for (let j = 0; j <= (9 - t) * 7; j++)
        for (let i = 0; i <= w; i++) {
          const x = l - 0.5 + i / 7,
            z = t - 0.5 + j / 7;
          const k = point(x, 0, z, 0, 1, 0, dye(x, z));
          if (i && j) quad(k - w - 2, k - 1, k, k - w - 1);
        }
    }
    // A quiet woven shell motif. The original room's repeated diamonds
    // are staggered and broken up where the pile catches the light.
    for (let j = 0; j < 10; j++)
      for (let i = 0; i < 19; i++) {
        const x = i + (j % 2 ? -0.22 : 0.32),
          z = 1.95 + j * 0.69;
        if (map.solid(Math.round(x), Math.round(z)) || x > 18.14 || x < -0.12 || z > 8.1) continue;
        const c = mix(dye(x, z), 0xffdab2, 0.105);
        top(x, 0.003, z, () => {
          art(c, [
            [-0.064, 0],
            [0, 0.107],
            [0.064, 0],
            [0, -0.085],
          ]);
          for (const s of both)
            art(c, [
              [s * 0.081, 0.052],
              [s * 0.168, 0.087],
              [s * 0.174, 0.042],
              [s * 0.081, -0.043],
            ]);
        });
      }
    // Gold-thread fern spandrels turn the border at the cutaway corners.
    for (const s of both)
      top(9 + s * 9.156, 0.006, 8.17, () => {
        for (const swap of [true, false]) {
          const pos = (a, b) => (swap ? [-s * b, a] : [-s * a, b]);
          const line = [];
          for (let i = 0; i < 10; i++) line.push(pos(i * 0.146, 0.047 + 0.171 * sin((i * PI) / 9)));
          stroke(wine, line, 0.051);
          stroke(honey, line, 0.019, 0.003);
          for (let i = 0; i < 6; i++) {
            const u = 0.192 + i * 0.169,
              v = 0.047 + 0.171 * sin((u * PI) / 1.314);
            art(
              i % 2 ? oak : honey,
              [pos(u, v), pos(u + 0.104, v + 0.104), pos(u + 0.228, v + 0.135), pos(u + 0.138, v + 0.034)],
              0.005,
            );
          }
        }
        art(
          gold,
          [
            [0, 0.07],
            [-s * 0.12, 0.209],
            [-s * 0.359, 0.352],
            [-s * 0.219, 0.122],
          ],
          0.008,
        );
      });
    top(9, 0.006, 8.33, () => {
      rect(wine, 0, 0, 0, 18.96, 0.108);
      for (const s of both) {
        rect(s === 1 ? gold : ivory, 0, s * 0.042, 0.003, 18.96, 0.018);
        rect(wine, s * 9.32, lobby ? 1.88 : 3.49, 0.001, 0.11, lobby ? 3.9 : 7.15);
        rect(gold, s * 9.32, lobby ? 1.88 : 3.49, 0.004, 0.042, lobby ? 3.9 : 7.15);
      }
      for (let i = -15; i <= 15; i++)
        art(
          straw,
          [
            [i * 0.594 - 0.063, 0],
            [i * 0.594, 0.046],
            [i * 0.594 + 0.063, 0],
            [i * 0.594, -0.046],
          ],
          0.004,
        );
    });
  }

  // Front plane of the skirting is at z, inside the last solid half tile.
  function wall(x, z, w) {
    at(x, 0, z, () => {
      slab(0xeac28c, 0, 1.58, -0.49, w, 3.16, 0.8, 0.075);
      slab(teal, 0, 0.465, -0.4, w, 0.93, 0.73, 0.053);
      const count = Math.round(w / 0.35);
      for (let i = 0; i < count; i++) {
        const u = w * ((i + 0.5) / count - 0.5);
        rect(petrol, u, 0.49, -0.027, w / count - 0.034, 0.61, 0.049);
        rect(jade, u, 0.49, -0.022, 0.028, 0.53);
        if (i % 2)
          art(
            gold,
            [
              [u - 0.062, 0.53],
              [u, 0.65],
              [u + 0.062, 0.53],
              [u, 0.41],
            ],
            -0.015,
          );
      }
      for (const [y, h, d, c] of [
        [0.082, 0.164, 0.34, walnut],
        [0.18, 0.043, 0.33, gold],
        [0.865, 0.094, 0.35, brass],
        [0.946, 0.09, 0.394, ivory],
        [2.89, 0.05, 0.28, gold],
        [2.99, 0.136, 0.35, petrol],
        [3.127, 0.161, 0.44, teal],
      ])
        slab(c, 0, y, -0.14, w, h, d, 0.031);
      slab(brass, 0, 3.214, -0.421, w + 0.036, 0.102, 1.052, 0.045);
      slab(straw, 0, 3.285, -0.421, w + 0.057, 0.068, 1.079, 0.055);
      slab(cherry, 0, 3.355, -0.421, w + 0.045, 0.094, 1.073, 0.057);
      slab(cherry, 0, 3.398, -0.421, w - 0.09, 0.046, 0.954, 0.052);
      slab(oak, 0, 3.424, -0.421, w - 0.19, 0.022, 0.856, 0.052);
      for (const s of both) slab(honey, 0, 3.438, -0.421 + s * 0.358, w - 0.287, 0.012, 0.026, 0.01);
    });
  }
  // Ferns in recessed copper troughs along the exposed cut. Leaf stems
  // point out from the same rhizome, with shorter new fronds in the centre.
  function fernBox(x, z, w, yaw = 0) {
    at(
      x,
      3.44,
      z,
      () => {
        slab(brass, 0, 0.024, 0, w, 0.092, 0.539, 0.164);
        slab(gold, 0, 0.075, 0, w + 0.019, 0.023, 0.546, 0.162);
        slab(petrol, 0, 0.089, 0, w - 0.051, 0.021, 0.476, 0.135);
        const bunches = Math.ceil(w / 0.489);
        for (let j = 0; j < bunches; j++) {
          const u = ((j - (bunches - 1) / 2) * (w - 0.296)) / bunches,
            v = 0.087 * sin(j * 4);
          for (let i = 0; i < 11; i++) {
            const angle = i * 2.4 + j * 0.927,
              f = i / 11;
            const c = pick([0x1d7657, 0x329344, 0x75b542, 0x95c542, 0x41a563]);
            leaf(
              c,
              u,
              0.093,
              v,
              angle,
              (0.294 + random() * 0.173) * (1 - 0.8 * f),
              0.044 + f * 0.276,
              0.048 + random() * 0.043,
              0.136,
            );
          }
          if (j % 2 === 0) {
            const h = 0.312 + 0.119 * random();
            for (let i = 0; i < 4; i++)
              orb(
                j % 3 ? 0xff9566 : ivory,
                u + 0.054 * cos(i * half),
                h,
                v + 0.052 * sin(i * half),
                0.058,
                0.05,
                0.058,
                6,
              );
            orb(lemon, u, h + 0.031, v, 0.049, 0.039, 0.049, 6);
          }
        }
      },
      yaw,
    );
  }
  function pier(x, z, h = 3.39) {
    turn(
      x,
      0,
      z,
      [
        [0, 0.234],
        [0.13, 0.235, iron],
        [0.19, 0.215, gold],
        [0.26, 0.167, silver],
        [h - 0.38, 0.151, ivory],
        [h - 0.32, 0.176, brass],
        [h - 0.23, 0.205, straw],
        [h - 0.06, 0.239, teal],
        [h, 0.242, gold],
      ],
      12,
    );
  }
  function stair(w) {
    const destination = 1 + Number(w.to.split(".")[1]),
      up = destination > level;
    // Leave the entire destination cell at y=0, including both arrival
    // directions. The northernmost 1F tile also has a clear collision bit.
    const lip = map.solid(w.x, 0) ? 0.47 : -0.525;
    at(w.x, 0, 0, () => {
      panel(ink, 0, 0.958, lip - 1.22, 2.3, 3.257, 0.18, 0.12);
      slab(ink, 0, -0.661, lip - 0.585, 1.96, 0.143, 1.253, 0.023);
      for (const s of both) {
        slab(deep, s * 1.02, 1.29, lip / 2, 0.28, 3.953, 2.45 - lip, 0.058);
        slab(brass, s * 1.02, 3.266, lip / 2, 0.3, 0.081, 2.45 - lip, 0.03);
        panel(iron, s * 0.916, 1.33, 1.18, 0.343, 2.66, 0.32, 0.091);
        panel(silver, s * 0.854, 1.34, 1.354, 0.117, 2.53, 0.07, 0.035);
        panel(straw, s * 0.738, 1.25, 1.306, 0.047, 2.45, 0.076, 0.018);
        pier(s * 1.11, 1.203);
      }
      // Increase headroom above the landing on 1F by recessing the entire
      // lintel one more tile. The steps start beyond the last open tile.
      for (let i = 0; i < 7; i++) {
        const w = up ? 1.72 : 1.72 - 0.055 * i,
          y = up ? 0.187 * (i + 1) : -0.079 * (i + 1);
        const z = lip - 0.087 - 0.17 * i;
        slab(up ? oak : iron, 0, y - 0.108, z, w, 0.21, 0.176, 0.018);
        slab(tint(up ? red : 0xbb4344, 1 - i * 0.119), 0, y - 0.087, z, w * 0.77, 0.203, 0.182, 0.013);
        const tread = z + (up ? 0.081 : -0.042);
        rod(up ? gold : silver, [-w * 0.38, y + 0.016, tread], [w * 0.38, y + 0.016, tread], 0.016, 6);
      }
      if (!up) {
        for (const s of both) {
          rod(gold, [s * 0.775, 0.694, 0.494], [s * 0.609, 0.102, -0.601], 0.044);
          for (let i = 0; i < 4; i++) {
            const x = s * (0.775 - 0.055 * i),
              z = 0.494 - 0.365 * i,
              y = 0.694 - 0.197 * i;
            rod(silver, [x, y - 0.749, z], [x, y, z], 0.028);
            orb(gold, x, y, z, i ? 0.048 : 0.077);
          }
        }
      }
      const front = lip + 0.85;
      panel(petrol, 0, 2.92, front - 0.486, 2.29, 0.94, 0.972, 0.17);
      panel(gold, 0, 2.544, front - 0.016, 2.19, 0.076, 0.097, 0.025);
      slab(straw, 0, 3.432, lip - 0.167, 2.465, 0.063, 2.142, 0.069);
      slab(teal, 0, 3.499, lip - 0.167, 2.364, 0.082, 2.054, 0.069);
      rim(gold, 0, 3.544, lip - 0.167, 2.148, 1.862, 0.157, 0.044);
      top(0, 3.548, lip - 0.167, () => seal(0, 0, 0, 0.48));
      at(
        0,
        2.95,
        front + 0.026,
        () => {
          panel(brass, 0, 0, 0, 1.49, 0.657, 0.12, 0.2);
          rect(ink, 0, 0, 0.068, 1.398, 0.573, 0.187);
          label(destination + "F", 0.209, 0, 0.079, 0.32, ivory);
          const d = up ? 1 : -1;
          stroke(
            mint,
            [
              [-0.522, -d * 0.076],
              [-0.362, d * 0.099],
              [-0.202, -d * 0.076],
            ],
            0.075,
            0.081,
          );
        },
        0,
        -0.32,
      );
      top(0, 0.007, 1.045, () => {
        rect(wine, 0, 0, 0, 1.39, 1.16, 0.122);
        rect(red, 0, 0, 0.003, 1.28, 1.09, 0.065);
        for (const s of both) rect(straw, s * 0.565, 0, 0.006, 0.044, 1.055);
        for (const v of [-0.32, -0.151])
          stroke(
            ivory,
            [
              [-0.229, v],
              [0, v + 0.112],
              [0.229, v],
            ],
            0.045,
            0.009,
          );
      });
    });
  }

  stage();
  carpet();
  if (lobby) {
    wall(5.5, 1.17, 7.92);
    for (const s of both) wall(14 + s * 1.774, 1.16, 1.35);
    for (const x of [2, 9, 12, 16]) {
      const yaw = x === 2 || x === 12 ? half : -half;
      at(x + 0.391 * sin(yaw), -0.012, 2.39, () => wall(0, 0, 3.56), yaw);
      pier(x, 1.167);
      fernBox(x, 2.264, 2.301, half);
    }
    for (const [x, w] of [
      [1, 3],
      [10.5, 4],
      [17, 3],
    ]) {
      wall(x, 4.156, w);
      fernBox(x, 3.714, w - 0.458);
      for (const side of both) pier(x + side * (w / 2 - 0.215), 4.206);
    }
  } else {
    let left = -0.5;
    for (const w of [...gates].sort((a, b) => a.x - b.x)) {
      const r = w.x - 1.1;
      wall((left + r) / 2, 1.16, r - left);
      left = w.x + 1.1;
    }
    wall((left + 18.5) / 2, 1.16, 18.5 - left);
    for (const x of [0, 18]) pier(x, 1.18);
    if (lab) for (const x of [0, 18]) plant(x, 0, 2, 1.04, true);
    for (const x of lab ? [4.658, 11.399, 16.726] : [4.85, 12.678, 16.91]) fernBox(x, 0.735, 1.616);
  }
  for (const w of gates) stair(w);
  return {
    at,
    top,
    slab,
    panel,
    rim,
    turn,
    drum,
    rod,
    orb,
    art,
    rect,
    arc,
    stroke,
    label,
    seal,
    tint,
    crystal,
    leaf,
    plant,
    vitrine,
    windowBay,
    lamp,
    finish,
  };
}
