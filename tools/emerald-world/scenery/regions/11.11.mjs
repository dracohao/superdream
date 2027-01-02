// Rustboro • Cutter's house and workshop
export const name = "Cutter’s House";
export const indoor = true;
export const actors = { 1: 2, 2: 1 };

export default function cuttersHouse({ T, root, map, random }) {
  const { sin, cos, PI, min, max, abs, exp, hypot, floor } = Math;
  const tau = 2 * PI,
    sides = [-1, 1];
  const pick = (a) => a[floor(random() * a.length)];
  const jitter = (r) => r * (2 * random() - 1);
  const ink = 0x272338,
    plum = 0x4b2934,
    walnut = 0x723835,
    bark = 0x844530;
  const cherry = 0xab5030,
    oak = 0xc1783e,
    amber = 0xe29a4c,
    ash = 0xffcb7b;
  const milk = 0xfff4cf,
    linen = 0xffe5ac,
    gold = 0xffbb39,
    brass = 0xb36a2c;
  const pine = 0x163f45,
    deep = 0x205c5e,
    teal = 0x288983,
    mint = 0x7ccabc;
  const wine = 0x982e2d,
    red = 0xdf4931,
    coral = 0xff7850;
  const steel = 0x53657c,
    blue = 0x87acbf,
    silver = 0xc8e4e1;
  const { width, height, warps } = map,
    mid = (width - 1) / 2,
    south = height - 0.5;
  const gate = (warps[0].x + warps[1].x) / 2;
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 });
  const rgb = new T.Color(),
    frame = new T.Matrix4(),
    p = new T.Vector3(),
    n = new T.Vector3();
  let position = [],
    normal = [],
    color = [],
    index = [];

  function finish(label) {
    const geo = new T.BufferGeometry();
    for (const [key, values] of Object.entries({ position, normal, color }))
      geo.setAttribute(key, new T.Float32BufferAttribute(values, 3));
    geo.setIndex(index);
    const mesh = new T.Mesh(geo, material);
    mesh.name = label;
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    position = [];
    normal = [];
    color = [];
    index = [];
  }

  // Local frames for turned parts, hanging tools and marquetry. Only uniform
  // scaling here, so a transformed direction is also the correct normal.
  function at(x, y, z, yaw, draw, scale = 1, pitch = 0, roll = 0) {
    const saved = frame.clone();
    frame.multiply(
      new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ"))
        .scale(p.setScalar(scale))
        .setPosition(x, y, z),
    );
    draw();
    frame.copy(saved);
  }

  function vertex(c, x, y, z, nx, ny, nz, light = 1) {
    p.set(x, y, z).applyMatrix4(frame);
    n.set(nx, ny, nz).transformDirection(frame);
    rgb.set(c);
    if (typeof light === "function") light = light(p.x, p.y, p.z);
    else light *= (0.91 + n.y * 0.11 + n.z * 0.056) * (1 - 0.25 * exp(-max(0, p.y) * 4));
    color.push(rgb.r * light, rgb.g * (0.04 + light * 0.96), rgb.b * (0.13 + light * 0.87));
    normal.push(n.x, n.y, n.z);
    return position.push(p.x, p.y, p.z) / 3 - 1;
  }

  const quad = (a, b, c, d) => index.push(a, b, c, a, c, d);
  function bridge(start, count) {
    for (let i = 0; i < count; i++) {
      const a = start + i,
        b = start + ((i + 1) % count);
      quad(a, b, b + count, a + count);
    }
  }
  function cap(start, count, up) {
    for (let i = 1; i < count - 1; i++) index.push(start, start + i + (up ? 0 : 1), start + i + (up ? 1 : 0));
  }

  // Rounded joinery. Four continuous rings keep the faces flat with a soft
  // highlight turning the edge. The narrower profile is for applied mouldings.
  function wood(c, x, y, z, w, h, d, radius = 0.032, top) {
    const r = min(radius, w * 0.47, d * 0.47),
      b = min(h * 0.36, 0.57 * r);
    const steps = r > 0.06 ? 3 : 2,
      count = 4 * steps;
    for (let j = 0; j < 4; j++) {
      const flat = j === 0 || j === 3,
        dir = j < 2 ? -1 : 1,
        R = flat ? r - b : r;
      const start = position.length / 3;
      for (let i = 0; i < count; i++) {
        const k = floor(i / steps),
          a = ((k + (i % steps) / (steps - 1)) * PI) / 2;
        const dx = sin(a),
          dz = cos(a);
        vertex(
          c,
          x + (k < 2 ? 1 : -1) * (w / 2 - r) + R * dx,
          y + dir * (h / 2 - (flat ? 0 : b)),
          z + (k === 0 || k === 3 ? 1 : -1) * (d / 2 - r) + R * dz,
          flat ? 0 : dx,
          flat ? dir : 0,
          flat ? 0 : dz,
        );
      }
      if (j) bridge(start - count, count);
      if (flat && !(top && j === 3)) cap(start, count, dir > 0);
    }
    if (!top) return;
    // Sample only the working faces more finely. The short first and last
    // rows meet the bevel at its exact arc vertices, even after packing.
    const arc = steps - 1,
      inner = Math.ceil((d - 2 * r) * 15),
      rows = 2 * arc + inner;
    const section = (u, v) => {
      const j = Math.round(rows * v);
      const angle = ((max(0, arc - min(j, rows - j)) / arc) * PI) / 2;
      const half = w / 2 - r + (r - b) * cos(angle);
      const dz = (d / 2 - r) * (1 - 2 * min(1, max(0, (j - arc) / inner)));
      return [x + (2 * u - 1) * half, y + h / 2, z + dz + Math.sign(dz) * (r - b) * sin(angle)];
    };
    surface(c, Math.ceil(w * 15), rows, section, (u, v) => {
      const [a, , t] = section(u, v);
      return top(a, t);
    });
  }

  // Soft, short contact shadows under objects smaller than the field shadow
  // map resolves. Each footprint is in the surface's own coordinate frame.
  const contacts =
    (...spots) =>
    (x, z) => {
      let occlusion = 0;
      for (const [cx, cz, w, d, strength] of spots)
        occlusion = max(occlusion, strength * exp(-(((x - cx) / w) ** 2) - ((z - cz) / d) ** 2));
      return (1 - occlusion) * (0.98 + 0.046 * sin(28 * z + sin(3 * x)) + 0.038 * cos(7 * x - z));
    };

  // Thin panels with their rounded edges facing into the room.
  function panel(c, x, y, z, w, h, depth, r) {
    at(x, y, z, 0, () => wood(c, 0, 0, 0, w, depth, h, r), 1, PI / 2);
  }

  function lathe(c, x, y, z, profile, segments = 10, depth = 1) {
    function end([h, r, value = 1], dir) {
      const start = position.length / 3;
      for (let i = 0; i < segments; i++) {
        const a = (tau * i) / segments;
        vertex(c, x + r * sin(a), y + h, z + r * cos(a) * depth, 0, dir, 0, value);
      }
      cap(start, segments, dir > 0);
    }
    end(profile[0], -1);
    for (let k = 0; k < profile.length; k++) {
      const [h, r, value = 1] = profile[k],
        start = position.length / 3;
      const prev = profile[max(0, k - 1)],
        next = profile[min(k + 1, profile.length - 1)];
      const dy = next[0] - prev[0],
        dr = prev[1] - next[1];
      for (let i = 0; i < segments; i++) {
        const a = (tau * i) / segments,
          u = sin(a),
          v = cos(a);
        vertex(c, x + u * r, y + h, z + v * r * depth, u * dy, dr, (v * dy) / depth, value);
      }
      if (k) bridge(start - segments, segments);
    }
    end(profile.at(-1), 1);
  }
  const disc = (c, x, y, z, r, h, bottom = r, count = 10) =>
    lathe(
      c,
      x,
      y,
      z,
      [
        [-h / 2, bottom, 0.81],
        [h / 2, r],
      ],
      count,
    );
  const button = (c, x, y, z, r, h = 0.04, count = 10) =>
    at(x, y, z, 0, () => disc(c, 0, 0, 0, r, h, r, count), 1, PI / 2);

  function oval(c, x, y, z, rx, ry, rz, count = 8) {
    const low = vertex(c, x, y - ry, z, 0, -1, 0, 0.6);
    for (let j = -1; j <= 1; j++) {
      const a = (j * PI) / 4,
        start = position.length / 3;
      for (let i = 0; i < count; i++) {
        const u = sin((i * tau) / count) * cos(a),
          v = cos((i * tau) / count) * cos(a);
        vertex(c, x + u * rx, y + sin(a) * ry, z + v * rz, u / rx, sin(a) / ry, v / rz, 0.92 + j * 0.14);
      }
      if (j > -1) bridge(start - count, count);
    }
    const high = vertex(c, x, y + ry, z, 0, 1, 0, 1.12);
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      index.push(low, low + 1 + j, low + 1 + i, high, high - count + i, high - count + j);
    }
  }

  function line(c, points, r, steps = 8, count = 6) {
    const curve = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
    const tube = new T.TubeGeometry(curve, steps, r, count);
    const { position: pos, normal: norm } = tube.attributes,
      start = position.length / 3;
    for (let i = 0; i < pos.count; i++)
      vertex(c, pos.getX(i), pos.getY(i), pos.getZ(i), norm.getX(i), norm.getY(i), norm.getZ(i));
    for (const i of tube.index.array) index.push(start + i);
  }

  // Parametric surfaces with shared normals. U runs east, V up or north.
  function surface(c, cols, rows, sample, light) {
    const points = [],
      stride = cols + 1,
      start = position.length / 3;
    const du = new T.Vector3(),
      dv = new T.Vector3();
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) points.push(new T.Vector3(...sample(i / cols, j / rows)));
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = j * stride + i,
          b = start + k,
          v = points[k];
        du.subVectors(points[k + (i < cols ? 1 : 0)], points[k - (i ? 1 : 0)]);
        dv.subVectors(points[k + (j < rows ? stride : 0)], points[k - (j ? stride : 0)]);
        du.cross(dv);
        vertex(c, v.x, v.y, v.z, du.x, du.y, du.z, light ? light(i / cols, j / rows) : 1);
        if (i && j) quad(b - stride - 1, b - stride, b, b - 1);
      }
  }

  function cutout(c, points, z, light = 1) {
    const start = position.length / 3;
    const xy = points.map(([x, y]) => new T.Vector2(x, y));
    for (const [x, y] of points) vertex(c, x, y, z, 0, 0, 1, light);
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(xy, []))
      index.push(start + a, start + b, start + d);
  }

  // The two rear rows are solid. All the tall furniture stops short of
  // z=1.5, including the plumbing behind the Lass's three walking positions.
  function sunlight(x, z) {
    const v = z - 4.28,
      u = x - 6.04 + z * 0.375;
    const pane = exp(-((u / 1.19) ** 8) - (v / 1.79) ** 8);
    const bars = (1 - 0.86 * exp(-74 * u * u)) * (1 - 0.87 * exp(-37 * v * v));
    return 0.75 * pane * bars + 0.29 * exp(-0.33 * u * u - 0.21 * v * v);
  }
  function ground(x, y, z) {
    const edge = max(0, min(x + 0.51, width - 0.49 - x, south + 0.08 - z, z - 1.34));
    const island = hypot(max(0, abs(x - 8.5) - 0.76), max(0, abs(z - 4.5) - 0.81));
    const plants = hypot(x - min(1, max(x, 0)), z - 8);
    const sun = sunlight(x, z),
      d = min(edge, island, max(0, plants - 0.24));
    const rug = max(0, max(abs(x - 2.5), abs(z - 4.5)) - 1.88);
    rgb.g *= 0.97 + sun * 0.12;
    rgb.b *= 1.04 - sun * 0.16;
    const shade = 0.17 * exp(-1.41 * island) + 0.15 * exp(-1.69 * edge);
    return (
      (0.88 + 0.72 * sun + 0.042 * sin(2 * x + 3 * z) + 0.024 * cos(2 * x - 8 * z)) *
      (1 - 0.63 * exp(-4.6 * d) - shade) *
      (1 - 0.27 * exp(-9 * rug))
    );
  }
  function thread(x, y, z) {
    const sun = sunlight(x, z);
    rgb.g *= 1 + 0.16 * sun;
    return 0.91 + 0.63 * sun + 0.04 * cos(17 * z);
  }

  // Tapered flecks and occasional split knots in waxed ash.
  function grain(x, y, z, length, w, tint, shade) {
    const bend = jitter(0.013),
      phase = random() * tau;
    surface(
      tint,
      7,
      1,
      (u, v) => [x + length * (u - 0.5), y, z + bend * sin(u * tau + phase) - (0.003 + w * sin(u * PI)) * v],
      () => shade,
    );
  }
  function boards() {
    const depth = south - 0.09;
    wood(plum, mid, -0.34, south - depth / 2, width + 0.54, 0.56, depth + 0.28, 0.07);
    wood(bark, mid, -0.05, south - depth / 2, width + 0.24, 0.07, depth + 0.15, 0.012);
    const step = (south - 1) / 16;
    for (let row = 0; row < 16; row++) {
      const z = south - row * step;
      let l = -0.5;
      while (l < width - 0.51) {
        let end = l + (l < 0 ? 1.76 + jitter(1) : 2.57 + jitter(0.7));
        if (end > width - 1.19) end = width - 0.5;
        const length = end - l,
          cols = Math.ceil(length * 6.4) + 2;
        const base = pick([0xe3ab6c, 0xe9ae69, 0xf0b774, 0xe4a062, 0xe6ae73, 0xe8a466]);
        surface(
          base,
          cols,
          5,
          (u, v) => {
            const a =
              u === 0 || u === 1 ? u * length : 0.022 + ((length - 0.044) * (u * cols - 1)) / (cols - 2);
            return [l + a, -0.009, z - [0, 0.022, 0.15, 0.32, step - 0.025, step][Math.round(v * 5)]];
          },
          (u, v) => (x, y, z) => {
            const seam = !u || !v || u === 1 || v === 1;
            return ground(x, y, z) * (seam ? 0.47 : v === 0.2 ? 1.08 : 1 + 0.05 * sin(u * 4 + v * 9));
          },
        );
        for (let i = 0; i < 3; i++)
          grain(
            l + length * (0.5 + jitter(0.23)),
            -0.005,
            z - ((i + 0.7) * step) / 3,
            length * (0.23 + jitter(0.18)),
            0.012 + random() * 0.012,
            i === 1 ? 0xcf8b52 : 0xf5be7c,
            ground,
          );
        if (random() < 0.23) {
          const x = l + length * (0.5 + jitter(0.25)),
            tz = z - 0.25 + jitter(0.126);
          const w = 0.416 + jitter(0.146),
            r = 0.043 + jitter(0.013),
            bend = jitter(0.032);
          for (const s of sides)
            surface(
              0xc98750,
              8,
              1,
              (u, v) => [
                x + (u - 0.5) * w,
                -0.003,
                tz + s * r * sin(PI * u) ** 5 - v * 0.013 + (u - 0.5) * bend,
              ],
              () => ground,
            );
          grain(x, -0.001, tz + 0.015, 0.29 * w, r * 0.6, 0xb87a4f, ground);
        }
        l = end;
      }
    }
    finish("Ash boards • afternoon light");
  }

  function apron() {
    for (const s of sides) {
      const x = mid + s * (width / 2 + 0.206);
      wood(walnut, x, -0.18, south / 2, 0.268, 0.86, south + 0.34, 0.055);
      wood(teal, x, 0.203, south / 2, 0.282, 0.145, south + 0.27);
      wood(oak, x, 0.307, south / 2, 0.32, 0.106, south + 0.28, 0.052);
      wood(ash, x - s * 0.083, 0.364, south / 2, 0.027, 0.012, south, 0.01);
      for (const [z, h] of [
        [1.25, 1.38],
        [4.77, 0.41],
        [south + 0.14, 0.44],
      ]) {
        wood(walnut, x, (h - 0.6) / 2, z, 0.34, h + 0.6, 0.34);
        wood(amber, x, h, z, 0.395, 0.098, 0.393, 0.057);
        disc(brass, x, h + 0.06, z, 0.082, 0.041, 0.103, 8);
        disc(gold, x, h + 0.086, z, 0.049, 0.019, 0.055, 8);
      }
      wood(deep, x, 0.65, 0.62, 0.243, 1.31, 1.22);
      wood(oak, x, 1.297, 0.62, 0.27, 0.111, 1.25);
      const lip = gate + s * 1.023,
        w = abs(lip - x) - 0.12,
        u = (lip + x - s * 0.12) / 2;
      wood(cherry, u, -0.221, south + 0.145, w, 0.588, 0.241);
      wood(pine, u, -0.226, south + 0.265, w - 0.062, 0.205, 0.037, 0.01);
      wood(amber, u, 0.08, south + 0.151, w + 0.024, 0.129, 0.282, 0.044);
      wood(ash, u, 0.037, south + 0.287, w, 0.031, 0.021, 0.009);
      // A maple stringer between the mortises. The lozenges and sprigs
      // repeat the rug's border in darker end grain.
      at(
        u,
        0.148,
        south + 0.151,
        0,
        () => {
          for (const t of sides) {
            const a = w / 2 - 0.189;
            cutout(
              bark,
              [
                [0.308 * t, 0],
                [0.574 * t, 0.022],
                [t * (a - 0.08), 0],
                [0.574 * t, -0.022],
              ],
              0,
            );
            diamond(cherry, t * a, 0, 0.082, 0.069, 0);
            for (const f of sides)
              cutout(
                bark,
                [
                  [0.091 * t, 0],
                  [0.198 * t, 0.067 * f],
                  [0.372 * t, 0.084 * f],
                  [0.249 * t, 0.028 * f],
                ],
                0,
              );
          }
          diamond(teal, 0, 0, 0.096, 0.088, 0);
          diamond(linen, 0, 0, 0.044, 0.048, 0.003);
        },
        1,
        -PI / 2,
      );
      for (const t of sides) button(gold, u + t * (w / 2 - 0.216), -0.22, south + 0.289, 0.056);
    }
    wood(plum, mid, -0.534, south + 0.16, width + 0.78, 0.178, 0.351, 0.079);
    wood(oak, mid, -0.444, south + 0.275, width + 0.74, 0.044, 0.095);
    wood(cherry, gate, -0.257, south + 0.12, 2.043, 0.417, 0.372);
    wood(amber, gate, -0.054, south + 0.154, 2.043, 0.091, 0.441);
    for (const s of sides) wood(brass, gate + s * 0.917, -0.008, south + 0.195, 0.115, 0.017, 0.347);
    finish("Cutaway • brass-bound threshold");
  }

  // Rounded woven bands share a plane with the centre. Coordinates on the
  // loom run towards the back of the room. Only the embroidery sits proud.
  function weave(w, h, r, bands) {
    let start,
      a = w / 2,
      b = h / 2;
    for (const [c, thickness] of bands) {
      for (const t of [0, thickness]) {
        start = position.length / 3;
        for (let i = 0; i < 24; i++) {
          const k = floor(i / 6),
            angle = ((k + (i % 6) / 5) * PI) / 2;
          vertex(
            c,
            (k === 0 || k === 3 ? 1 : -1) * (a - r) + (r - t) * cos(angle),
            (k < 2 ? 1 : -1) * (b - r) + (r - t) * sin(angle),
            0,
            0,
            0,
            1,
            thread,
          );
        }
      }
      bridge(start - 24, 24);
      a -= thickness;
      b -= thickness;
      r -= thickness;
    }
    cap(start, 24, true);
  }
  function diamond(c, x, y, w, h, z) {
    cutout(
      c,
      [
        [x, y - h],
        [x + w, y],
        [x, y + h],
        [x - w, y],
      ],
      z,
      thread,
    );
  }
  function tapestry() {
    at(
      2.5,
      0.005,
      4.5,
      0,
      () => {
        weave(3.84, 3.84, 0.59, [
          [wine, 0.064],
          [ash, 0.038],
          [red, 0.18],
          [linen, 0.066],
          [0xe98539, 0.037],
          [0xffb75e, 0.021],
        ]);
        for (const s of sides) {
          for (let i = -6; i <= 6; i++) {
            diamond(i % 2 ? ash : milk, 1.73 * s, i * 0.218, 0.052, 0.072, 0.003);
            diamond(i % 2 ? ash : milk, i * 0.218, 1.73 * s, 0.072, 0.052, 0.003);
          }
          for (let i = -17; i <= 17; i++) {
            const x = i * 0.081,
              h = 1.986 + jitter(0.018);
            cutout(
              i % 3 ? linen : ash,
              [
                [x - 0.025, s * 1.913],
                [x + 0.022, s * 1.913],
                [x + 0.015, h * s],
                [x - 0.016, h * s],
              ],
              -0.004,
              thread,
            );
          }
        }
        // A pollarded tree with paired shoots. A split down each leaf changes
        // yarn colour, and the branching trunk is a single woven silhouette.
        const leaf = (x, y, dx, dy, w, c, other) => {
          const len = hypot(dx, dy);
          for (const s of sides) {
            const shape = [[x, y]];
            for (let i = 1; i <= 6; i++) {
              const t = i / 6,
                r = (s * w * sin(t * PI)) / len;
              shape.push([x + t * dx - dy * r, y + t * dy + dx * r]);
            }
            cutout(s < 0 ? c : other, shape, 0.009, thread);
          }
        };
        const half = [
          [0, -0.765],
          [0.627, -1.003],
          [0.31, -0.778],
          [0.162, -0.525],
          [0.135, -0.252],
          [0.332, -0.141],
          [0.77, -0.092],
          [0.89, -0.016],
          [0.457, -0.035],
          [0.659, 0.241],
          [0.32, 0.015],
          [0.128, -0.03],
          [0.101, 0.217],
          [0.428, 0.497],
          [0.08, 0.351],
          [0, 0.709],
        ];
        cutout(
          wine,
          half.concat(
            half
              .slice(1, -1)
              .reverse()
              .map(([x, y]) => [-x, y]),
          ),
          0.005,
          thread,
        );
        for (const s of sides) {
          for (const [x, y, dx, dy, w, a, b] of [
            [0.14, 0.581, 0.468, 0.534, 0.132, teal, deep],
            [0.5, 0.42, 0.555, 0.276, 0.127, red, wine],
            [0.733, 0.089, 0.632, 0.153, 0.156, deep, teal],
            [0.84, -0.158, 0.348, -0.343, 0.108, red, wine],
            [0.467, -0.198, 0.261, -0.459, 0.122, teal, deep],
          ])
            leaf(s * x, y, s * dx, dy, w, a, b);
          for (const [x, y] of [
            [1.14, 1.09],
            [1.14, -1.09],
            [0.43, 0.267],
            [0.805, 0.885],
          ])
            diamond(milk, x * s, y, 0.078, 0.112, 0.006);
          for (let i = 0; i < 4; i++)
            diamond(red, (0.287 + 0.208 * i) * s, -1.208 + i * 0.079, 0.061, 0.04, 0.006);
        }
        leaf(0, 0.677, 0, 0.663, 0.159, red, wine);
        diamond(milk, 0, -1.063, 0.142, 0.248, 0.009);
        diamond(red, 0, -1.063, 0.062, 0.118, 0.013);
      },
      1,
      -PI / 2,
    );
    at(
      gate,
      0.006,
      warps[0].z,
      0,
      () => {
        weave(2, 0.956, 0.205, [
          [pine, 0.05],
          [mint, 0.043],
          [deep, 0.054],
          [teal, 0.013],
        ]);
        for (const warp of warps) {
          const x = warp.x - gate;
          for (const [dy, c] of [
            [0.05, milk],
            [-0.123, mint],
          ])
            cutout(
              c,
              [
                [x - 0.242, dy],
                [x, dy - 0.141],
                [x + 0.242, dy],
                [x + 0.242, dy + 0.113],
                [x, dy - 0.018],
                [x - 0.242, dy + 0.113],
              ],
              0.004,
              thread,
            );
        }
        diamond(gold, 0, 0, 0.067, 0.136, 0.004);
      },
      1,
      -PI / 2,
    );
    finish("Tree of life • double exit runner");
  }

  function shell() {
    wood(walnut, mid, 1.57, -0.123, width + 0.28, 4.28, 0.43, 0.04);
    surface(
      0xffdfa2,
      44,
      8,
      (u, v) => [u * width - 0.5, 3.62 * v, 0.102],
      (u, v) => 0.71 + 0.26 * sin(v * PI) + 0.16 * sin(17 * u) - 0.16 * sin(7 * u),
    );
    wood(deep, mid, 0.55, 0.144, width, 1.1, 0.119);
    for (const x of [-0.51, 3.476, 7.389, 10.51]) {
      wood(bark, x, 1.742, 0.135, 0.219, 3.615, 0.399, 0.05);
      wood(oak, x, 2.325, 0.337, 0.148, 2.398, 0.039, 0.016);
      for (const y of [1.148, 3.465]) {
        wood(walnut, x, y, 0.153, 0.305, 0.182, 0.458);
        wood(amber, x, y + 0.084, 0.156, 0.328, 0.056, 0.481);
        button(brass, x, y, 0.39, 0.044);
      }
      for (const s of sides) {
        if (x + 0.6 * s < 0 || x + 0.6 * s > 10) continue;
        at(
          x + s * 0.313,
          3.258,
          0.191,
          0,
          () => {
            wood(cherry, 0, 0, 0, 0.138, 0.799, 0.164);
            wood(amber, 0, 0, 0.081, 0.081, 0.712, 0.021);
            for (const h of [-0.248, 0.248]) button(walnut, 0, h, 0.091, 0.029);
          },
          1,
          0,
          -s * 0.81,
        );
      }
    }
    wood(walnut, mid, 3.624, 0.028, width + 0.457, 0.22, 0.701, 0.053);
    wood(amber, mid, 3.558, 0.352, width + 0.543, 0.066, 0.112);
    wood(oak, mid, 3.781, 0.028, width + 0.58, 0.135, 0.765, 0.056);
    for (let i = 0; i < 16; i++)
      grain(
        i * 0.695 - 0.224,
        3.852,
        0.03 + jitter(0.265),
        0.77 + jitter(0.32),
        0.025,
        i % 3 ? 0xad5a32 : amber,
        1,
      );
    for (const x of [-0.52, 3.476, 7.389, 10.52]) {
      wood(bark, x, 3.847, 0.011, 0.248, 0.035, 0.805);
      for (const z of [-0.21, 0.227]) disc(gold, x, 3.873, z, 0.045, 0.028, 0.056, 8);
    }
    finish("Timber frame • pegged braces");
  }

  // Folded blades run from deep green hearts to light-catching tips.
  function foliage(x, y, z, size, count, hanging = false) {
    for (let i = 0; i < count; i++) {
      const t = i / count,
        reach = (0.415 - 0.235 * t + jitter(0.066)) * size;
      const rise = (0.02 + 0.59 * t + jitter(0.095) - (hanging ? 0.41 : 0)) * size;
      const c = pick(t < 0.41 ? [0x227553, 0x308945, 0x40983e] : [0x65ae32, 0x96c735, 0x58aa4a]);
      at(x, y, z, 2.4 * i + jitter(0.22), () => {
        surface(
          c,
          2,
          5,
          (u, v) => {
            const w = (0.011 + 0.124 * sin(PI * v) ** 0.8) * size;
            return [(2 * u - 1) * w, rise * v + 0.233 * size * sin(PI * v) - w * abs(0.5 - u), -reach * v];
          },
          (u, v) => 0.5 + 0.66 * v + (u === 0.5 ? 0.2 : 0),
        );
      });
    }
  }

  function pot(x, y, z, size, paint, blooms = false) {
    at(
      x,
      y,
      z,
      random(),
      () => {
        lathe(
          paint,
          0,
          0,
          0,
          [
            [0, 0.169, 0.59],
            [0.059, 0.193],
            [0.317, 0.253],
            [0.374, 0.25],
          ],
          12,
        );
        disc(linen, 0, 0.251, 0, 0.248, 0.042, 0.239, 12);
        disc(paint, 0, 0.351, 0, 0.284, 0.097, 0.277, 12);
        disc(plum, 0, 0.403, 0, 0.244, 0.019, 0.24, 12);
        if (!blooms) return;
        foliage(0, 0.41, 0, 0.94, 13);
        for (let i = 0; i < 5; i++) {
          const dx = 0.2 * cos(2.4 * i),
            dz = 0.17 * sin(2.4 * i),
            h = 0.86 + random() * 0.35;
          disc(0x548934, dx, (h + 0.38) / 2, dz, 0.016, h - 0.38, 0.021, 5);
          for (let j = 0; j < 5; j++) {
            const a = (tau * j) / 5;
            oval(
              i % 2 ? milk : coral,
              dx + 0.079 * cos(a),
              h + 0.057 * sin(a),
              dz - 0.063 * sin(a),
              0.065,
              0.058,
              0.063,
              6,
            );
          }
          oval(gold, dx, h + 0.036, dz + 0.04, 0.057, 0.057, 0.057, 6);
        }
      },
      size,
    );
  }

  function trees() {
    // These two pots are the only solid cells on the exit row. Keep their
    // crowns low, with a clear margin to the traversable row behind them.
    for (const x of [0, 1]) {
      pot(x, 0, 8, 1.19, x ? teal : cherry);
      line(
        bark,
        [
          [x, 0.44, 8],
          [x + 0.054, 0.614, 8],
          [x - 0.036, 0.932, 8],
        ],
        0.058,
      );
      foliage(x, 0.478, 8, 0.526, 8);
      foliage(x - 0.016, x ? 0.777 : 0.864, 8, 0.945, 21);
      for (let i = 0; i < 5; i++) {
        const a = i * 2.4,
          h = (x ? 0.99 : 1.063) + jitter(0.106);
        const u = x + cos(a) * 0.288,
          v = 8 + sin(a) * 0.288;
        line(
          0x548934,
          [
            [x, 0.826, 8],
            [u, h + 0.044, v],
          ],
          0.019,
          1,
          5,
        );
        oval(x ? gold : coral, u, h, v, 0.067, 0.079, 0.07);
        oval(0x598431, u, h + 0.074, v, 0.036, 0.018, 0.037, 6);
      }
    }
    finish("Dwarf citrus • fired clay");
  }

  function windowBay() {
    at(6.055, 1.281, 0.127, 0, () => {
      // A curved transom with a painted sky and layers of sunlit hills.
      const crown = (x) => 1.56 + 0.487 * (1 - (x / 1.11) ** 2);
      surface(
        0x62cced,
        18,
        6,
        (u, v) => {
          const x = (2 * u - 1) * 1.11;
          return [x, v * crown(x), 0.012];
        },
        (u, v) => () => {
          rgb.lerp(new T.Color(0xfffdb1), (1 - v) ** 1.5);
          return 1.83;
        },
      );
      for (let i = 0; i < 6; i++)
        oval(milk, -0.69 + 0.127 * i, 1.25 + 0.043 * sin(i), 0.031, 0.21, 0.093 + random() * 0.09, 0.015);
      for (let k = 0; k < 3; k++)
        surface(
          [0x65bec6, 0x419485, 0x8bbd49][k],
          26,
          1,
          (u, v) => [
            2.22 * (u - 0.5),
            v * (0.967 - 0.27 * k + 0.127 * cos(11 * u + k * 4) + jitter(0.048)),
            0.054 + k * 0.011,
          ],
          (u, v) => 1.08 + v * 0.62,
        );
      for (let i = 0; i < 17; i++) {
        const x = (i - 8) * 0.121;
        oval(
          pick([0xaad342, 0x77b331, 0xd2de53]),
          x,
          0.22 + x * x * 0.22 + jitter(0.117),
          0.099 + i * 0.003,
          0.133,
          0.19 + random() * 0.09,
          0.034,
        );
      }
      for (const [offset, c, r, z] of [
        [0.043, bark, 0.083, 0.168],
        [0, ash, 0.043, 0.226],
      ]) {
        const arch = Array.from({ length: 9 }, (_, i) => {
          const x = ((i - 4) * 1.11) / 4;
          return [x, crown(x) + offset, z];
        });
        line(c, arch, r, 20, 8);
      }
      for (const x of [-1.108, 0, 1.108])
        wood(linen, x, 0.5 * crown(x), 0.18, x ? 0.104 : 0.071, crown(x), 0.109, 0.026);
      for (const h of [0.093, 0.881, 1.57]) wood(linen, 0, h, 0.192, 2.208, 0.069, 0.097);
      for (const s of sides)
        line(
          ash,
          [
            [0, 1.573, 0.194],
            [s * 0.693, 1.852, 0.194],
          ],
          0.029,
          1,
        );
      wood(bark, 0, -0.026, 0.213, 2.522, 0.123, 0.438);
      wood(ash, 0, 0.042, 0.217, 2.581, 0.089, 0.469);
      // Linen edged, gathered red curtains held open with tasseled cords.
      for (const s of sides) {
        const cloth = (u, v) => {
          const w = 0.231 + 1.074 * (v - 0.35) ** 2 + 0.053 * cos(v * tau);
          return [
            s * (1.156 - w * 0.39) + (u - 0.5) * w,
            0.117 + v * 1.582 + 0.019 * cos(u * tau * 3),
            0.323 + 0.056 * sin(u * tau * 3) + 0.068 * sin(PI * v),
          ];
        };
        surface(red, 18, 12, cloth, (u, v) => 0.79 + 0.26 * sin(u * tau * 3) + 0.21 * v);
        for (const hem of [0.068, 0.137])
          surface(ash, 18, 1, (u, v) => {
            const [x, y, z] = cloth(u, hem + v * 0.029);
            return [x, y, z + 0.022];
          });
        oval(gold, s * 1.081, 0.688, 0.403, 0.143, 0.059, 0.129);
        oval(ash, s * 1.045, 0.572, 0.467, 0.048, 0.106, 0.047);
        oval(gold, s * 1.105, 1.743, 0.339, 0.086, 0.085, 0.098);
      }
      pot(0.709, 0.085, 0.291, 0.507, deep, true);
    });
    finish("Rusturf hills through the fanlight");
  }

  function pull(x, y, z) {
    button(plum, x, y, z, 0.064, 0.028, 8);
    button(brass, x, y, z + 0.023, 0.051);
    oval(gold, x, y, z + 0.065, 0.059, 0.054, 0.042);
  }
  function drawer(x, y, z, w, h, c) {
    panel(c, x, y, z, w, h, 0.066, 0.039);
    panel(c === teal ? 0x329a8d : amber, x, y, z + 0.033, w - 0.117, h - 0.09, 0.028, 0.029);
    pull(x, y, z + 0.051);
  }
  function mug(x, y, z, c, scale = 1) {
    at(
      x,
      y,
      z,
      0.2,
      () => {
        lathe(
          c,
          0,
          0,
          0,
          [
            [0, 0.085],
            [0.053, 0.12],
            [0.223, 0.122],
            [0.237, 0.11],
          ],
          12,
        );
        disc(linen, 0, 0.238, 0, 0.117, 0.018, 0.125, 12);
        disc(bark, 0, 0.248, 0, 0.095, 0.008, 0.097, 12);
        line(
          c,
          [
            [0.106, 0.181, 0],
            [0.199, 0.191, 0],
            [0.201, 0.105, 0],
            [0.101, 0.058, 0],
          ],
          0.024,
        );
      },
      scale,
    );
  }

  function library() {
    // The two west bays are the bookcase and glass-front cupboard.
    at(0.51, 0, 0.849, 0, () => {
      wood(pine, 0, 1.246, -0.31, 1.808, 2.428, 0.219);
      for (const s of sides) {
        wood(deep, s * 0.832, 1.259, 0.068, 0.153, 2.445, 0.894);
        wood(teal, s * 0.828, 1.236, 0.507, 0.092, 2.314, 0.039);
        wood(walnut, s * 0.762, 0.097, 0.04, 0.191, 0.19, 0.833);
        drawer(s * 0.377, 0.332, 0.449, 0.738, 0.358, teal);
      }
      for (const h of [0.149, 0.56, 1.174, 1.788, 2.415]) {
        wood(deep, 0, h, 0.036, 1.828, 0.107, 0.931);
        wood(h === 2.415 ? gold : amber, 0, h + 0.021, 0.498, 1.816, 0.034, 0.03, 0.012);
      }
      wood(teal, 0, 2.505, 0.041, 1.908, 0.117, 1.009, 0.066);
      wood(
        mint,
        0,
        2.562,
        0.041,
        1.844,
        0.055,
        0.946,
        0.032,
        contacts([-0.484, 0.069, 0.279, 0.242, 0.84], [0.31, 0.024, 0.429, 0.379, 0.8]),
      );
      for (const h of [0.614, 1.228, 1.842]) {
        let x = -0.728;
        const stop = h > 1 && h < 1.5 ? 0.26 : 0.74;
        while (x < stop - 0.11) {
          const w = min(0.145 + jitter(0.047), stop - x),
            tall = 0.435 + jitter(0.072);
          const c = pick([0xb03e2f, 0xf29139, 0x519595, 0x68a157, 0xffd573, 0x4c5582, 0xde6140]);
          const z = 0.222 + jitter(0.028),
            u = x + w / 2;
          wood(c, u, h + tall / 2, z, w - 0.006, tall, 0.391, 0.024);
          for (const f of [0.178, 0.846])
            panel(ash, u, h + f * tall, z + 0.199, w - 0.021, 0.022, 0.012, 0.007);
          x += w + 0.007;
        }
      }
      for (let i = 0; i < 3; i++) {
        const h = 1.28 + 0.107 * i;
        wood([cherry, teal, red][i], 0.5, h, 0.189, 0.433, 0.108, 0.396);
        wood(linen, 0.49, h, 0.387, 0.392, 0.064, 0.017);
      }
      pot(-0.438, 2.591, 0.069, 0.721, red);
      foliage(-0.438, 2.873, 0.069, 1.03, 18);
      for (let i = 0; i < 3; i++) {
        const u = i === 2 ? 0.382 : 0.226 + i * 0.295,
          h = i === 2 ? 2.978 : 2.737;
        at(u, h, 0.021, jitter(0.116), () => {
          button(linen, 0, 0, 0, 0.146, 0.699, 12);
          button(oak, 0, 0, 0.353, 0.099, 0.017);
          button(ash, 0, 0, 0.367, 0.073, 0.017);
          button(red, 0, 0, 0.069, 0.153, 0.081);
        });
      }
    });

    at(2.444, 0, 0.853, 0, () => {
      wood(walnut, 0, 0.936, 0, 1.824, 1.675, 0.887, 0.062);
      for (const s of sides) {
        wood(bark, s * 0.776, 0.104, 0, 0.164, 0.202, 0.786);
        drawer(s * 0.437, 0.389, 0.462, 0.838, 0.471, oak);
        const x = s * 0.422;
        panel(amber, x, 1.189, 0.451, 0.83, 1.05, 0.086, 0.052);
        panel(pine, x, 1.189, 0.498, 0.72, 0.918, 0.029, 0.051);
        surface(
          0x6594ac,
          3,
          6,
          (u, v) => [x + (u - 0.5) * 0.656, 0.772 + v * 0.832, 0.517],
          (u, v) => 0.45 + v * 0.72,
        );
        for (let i = 0; i < 3; i++) {
          const h = 0.844 + i * 0.068;
          oval(0x9edfdf, x, h, 0.53, 0.218, 0.051, 0.019);
          oval(0xd5efe0, x, h + 0.025, 0.535, 0.232, 0.026, 0.018);
        }
        panel(0x346079, x, 1.088, 0.528, 0.657, 0.051, 0.036, 0.018);
        for (const t of sides) {
          const dx = x + t * 0.15;
          oval(0xa5d3d5, dx, 1.211, 0.53, 0.108, 0.12, 0.027);
          panel(s === t ? mint : silver, dx, 1.317, 0.539, 0.214, 0.041, 0.023, 0.017);
        }
        for (const [left, span] of [
          [-0.294, 0.057],
          [-0.176, 0.124],
        ]) {
          const a = x + left;
          cutout(
            0xb6e7ec,
            [
              [a, 1.31],
              [a + 0.228, 1.591],
              [a + span + 0.228, 1.591],
              [a + span, 1.31],
            ],
            0.568,
          );
        }
        pull(s * 0.091, 1.11, 0.536);
      }
      wood(cherry, 0, 1.767, 0.048, 1.931, 0.143, 1.008, 0.064);
      wood(
        amber,
        0,
        1.853,
        0.049,
        1.901,
        0.077,
        0.994,
        0.051,
        contacts([-0.288, 0.104, 0.728, 0.387, 0.71], [0.639, -0.037, 0.21, 0.218, 0.65]),
      );
      wood(
        walnut,
        -0.204,
        1.928,
        0.122,
        1.244,
        0.078,
        0.626,
        0.129,
        contacts([-0.445, 0.071, 0.273, 0.194, 0.84], [0.131, 0.177, 0.158, 0.112, 0.87]),
      );
      lathe(
        teal,
        -0.411,
        1.964,
        0.071,
        [
          [0, 0.131],
          [0.132, 0.235],
          [0.28, 0.212],
          [0.368, 0.151],
        ],
        14,
      );
      disc(linen, -0.411, 2.33, 0.071, 0.177, 0.036, 0.173);
      oval(teal, -0.411, 2.355, 0.071, 0.157, 0.066, 0.154);
      oval(gold, -0.411, 2.429, 0.071, 0.043, 0.043, 0.043);
      line(
        teal,
        [
          [-0.244, 2.1, 0.09],
          [-0.131, 2.17, 0.09],
          [-0.068, 2.308, 0.09],
        ],
        0.057,
      );
      line(
        teal,
        [
          [-0.58, 2.236, 0.08],
          [-0.751, 2.262, 0.08],
          [-0.757, 2.119, 0.08],
          [-0.59, 2.072, 0.08],
        ],
        0.032,
      );
      mug(0.176, 1.968, 0.177, milk);
      pot(0.648, 1.895, -0.041, 0.616, teal, true);
      // A wide steel saw in a pair of pegs, complete with set teeth, a
      // D-shaped grip, nickel edge and twin bolts in the heel.
      panel(bark, 0, 2.91, -0.585, 1.74, 0.515, 0.166, 0.111);
      panel(deep, 0, 2.91, -0.494, 1.646, 0.432, 0.04, 0.089);
      for (const x of [-0.547, 0.338]) button(gold, x, x < 0 ? 2.848 : 2.76, -0.346, 0.048, 0.273);
      at(
        0,
        2.943,
        -0.272,
        0,
        () => {
          cutout(
            blue,
            [
              [-0.751, 0.13],
              [-0.742, -0.024],
              [0.441, -0.163],
              [0.408, 0.129],
            ],
            0,
          );
          cutout(
            silver,
            [
              [-0.751, 0.13],
              [-0.751, 0.081],
              [0.39, 0.067],
              [0.39, 0.129],
            ],
            0.006,
          );
          for (let i = 0; i < 16; i++) {
            const a = -0.742 + i * 0.071,
              b = -0.022 - i * 0.0083;
            cutout(
              milk,
              [
                [a, b],
                [a + 0.061, b - 0.061],
                [a + 0.073, b - 0.009],
              ],
              0.003,
            );
          }
          panel(cherry, 0.441, 0, 0.01, 0.21, 0.411, 0.098, 0.055);
          line(
            coral,
            [
              [0.45, 0.145, 0.033],
              [0.673, 0.169, 0.033],
              [0.726, 0, 0.033],
              [0.713, -0.161, 0.033],
              [0.414, -0.164, 0.033],
            ],
            0.065,
            12,
            8,
          );
          for (const y of [-0.088, 0.088]) button(gold, 0.418, y, 0.064, 0.03);
        },
        1,
        -0.23,
        -0.061,
      );
    });
    finish("Journals, plans and glazed tea cupboard");
  }

  function tools() {
    at(4.239, 2.405, 0.331, 0, () => {
      panel(walnut, 0, 0, 0, 1.32, 1.916, 0.194, 0.084);
      panel(amber, 0, 0, 0.096, 1.244, 1.828, 0.072, 0.078);
      panel(pine, 0, 0, 0.134, 1.162, 1.75, 0.032, 0.065);
      for (const x of [-0.478, 0.478]) for (const h of [-0.76, 0.76]) button(gold, x, h, 0.159, 0.032);
      // The broad axe on the sign outside. Steel cheek, bright ground
      // bevel, an offset hickory haft and a wound leather grip.
      at(
        -0.163,
        0.013,
        0.282,
        0,
        () => {
          for (const x of [-0.111, 0.127]) button(brass, x, 0.402, -0.052, 0.039, 0.233);
          line(
            amber,
            [
              [-0.048, -0.747, 0],
              [0.024, -0.439, 0],
              [0.013, -0.12, 0],
              [-0.032, 0.3, 0],
              [0, 0.716, 0],
            ],
            0.061,
            14,
            9,
          );
          disc(ash, 0, 0.712, 0, 0.057, 0.029, 0.062, 9);
          for (let i = 0; i < 5; i++)
            disc(
              i === 4 ? gold : cherry,
              -0.037 + i * 0.013,
              -0.708 + i * 0.062,
              0,
              i === 0 ? 0.081 : 0.069,
              0.067,
              i === 0 ? 0.094 : 0.075,
            );
          const edge = [
            [0.387, 0.78],
            [0.441, 0.674],
            [0.465, 0.529],
            [0.46, 0.378],
            [0.419, 0.251],
          ];
          const heel = [
            [-0.194, 0.669],
            [0.117, 0.669],
            [0.259, 0.712],
          ];
          const beard = [
            [0.298, 0.359],
            [0.123, 0.43],
            [-0.194, 0.453],
          ];
          const shape = [...heel, ...edge, ...beard];
          cutout(steel, shape, -0.07);
          for (let i = 0; i < shape.length; i++) {
            const [a, b] = shape[i],
              [x, y] = shape[(i + 1) % shape.length];
            surface(steel, 1, 1, (u, v) => [a + u * (x - a), b + u * (y - b), v * 0.141 - 0.07]);
          }
          cutout(blue, shape, 0.071);
          // A cool reflection across the cheek, tapering into the honed edge.
          cutout(
            silver,
            [
              [0.101, 0.66],
              [0.163, 0.68],
              [0.257, 0.5],
              [0.198, 0.462],
            ],
            0.074,
          );
          cutout(
            silver,
            [...edge, ...edge.map(([x, y]) => [x - 0.083, 0.53 + (y - 0.53) * 0.73]).reverse()],
            0.076,
          );
          cutout(
            steel,
            [
              [-0.195, 0.456],
              [0.121, 0.432],
              [0.3, 0.373],
              [0.352, 0.648],
              [0.135, 0.551],
              [-0.195, 0.559],
            ],
            0.078,
          );
          button(brass, -0.026, 0.549, 0.08, 0.069);
          button(gold, -0.026, 0.549, 0.106, 0.04);
        },
        1,
        -0.148,
        -0.36,
      );
      // Graduated firmer chisels in a slotted rack.
      for (let i = 0; i < 3; i++) {
        const x = 0.097 + i * 0.16,
          h = -0.294 + 0.077 * i;
        panel(silver, x, h - 0.195, 0.259, 0.047 + 0.019 * i, 0.382, 0.029, 0.009);
        lathe(
          i === 1 ? amber : red,
          x,
          h,
          0.259,
          [
            [0, 0.039],
            [0.099, 0.059],
            [0.217, 0.06],
            [0.25, 0.038],
          ],
          8,
        );
        disc(gold, x, h, 0.259, 0.048, 0.066);
      }
      wood(oak, 0.263, -0.338, 0.332, 0.61, 0.101, 0.069);
      for (const x of [0, 0.517]) button(gold, x, -0.338, 0.29, 0.025, 0.188);
    });
  }

  // Pale cambium, heartwood and off-centre growth rings on the bark rounds.
  function round(c, x, y, z, r, length, rings = 3) {
    const h = y + length / 2;
    disc(c, x, y, z, r, length, r * 0.97, 13);
    disc(ash, x, h, z, r * 0.877, 0.012, r * 0.89, 13);
    for (let i = 0; i < rings; i++) {
      const u = x + 0.059 * r,
        v = z - 0.071 * r;
      const radius = (0.692 - i * 0.194) * r;
      disc(i === 0 ? oak : cherry, u, h + 0.007 + i * 0.009, v, radius, 0.006, radius, 12);
      disc(
        i === rings - 1 ? amber : 0xefaf5b,
        u,
        h + 0.011 + i * 0.009,
        v,
        radius * 0.868,
        0.006,
        radius * 0.891,
        12,
      );
    }
  }
  function shaving(x, y, z, size, angle) {
    at(
      x,
      y,
      z,
      angle,
      () => {
        surface(
          ash,
          1,
          18,
          (u, v) => {
            const t = 3.22 * PI * v,
              r = 0.068 - 0.045 * v;
            return [(u - 0.5) * 0.046 + v * 0.05, 0.068 - cos(t) * r, -sin(t) * r];
          },
          (u, v) => 0.78 + u * 0.31 - 0.23 * v,
        );
      },
      size,
    );
  }
  function plane() {
    // Cast sole, front knob, brass lever cap and a bent rosewood tote.
    wood(steel, 0, 0.046, 0, 0.8, 0.087, 0.237, 0.053);
    wood(pine, 0, 0.113, 0, 0.759, 0.081, 0.222, 0.068);
    lathe(cherry, -0.275, 0.138, 0, [
      [0, 0.052],
      [0.083, 0.044],
      [0.151, 0.081],
      [0.199, 0.047],
    ]);
    disc(gold, -0.275, 0.339, 0, 0.029, 0.02);
    lathe(
      cherry,
      0.266,
      0.149,
      0,
      [
        [0, 0.086],
        [0.036, 0.081],
        [0.087, 0.045],
      ],
      10,
      0.81,
    );
    line(
      bark,
      [
        [0.266, 0.196, 0],
        [0.21, 0.271, 0],
        [0.225, 0.365, 0],
        [0.314, 0.41, 0],
      ],
      0.049,
      10,
      8,
    );
    // Brass depth wheel behind the iron, on a short threaded spindle.
    at(
      0.049,
      0.273,
      0,
      0,
      () => {
        disc(steel, 0, 0.037, 0, 0.019, 0.137);
        lathe(
          gold,
          0,
          0.074,
          0,
          [
            [0, 0.061],
            [0.012, 0.074],
            [0.043, 0.074],
            [0.055, 0.056],
          ],
          12,
        );
      },
      1,
      0,
      -1.193,
    );
    oval(cherry, 0.314, 0.41, 0, 0.046, 0.044, 0.045);
    at(
      -0.032,
      0.226,
      0,
      0,
      () => {
        wood(silver, 0, 0, 0, 0.041, 0.325, 0.169);
        wood(gold, -0.04, -0.01, 0, 0.059, 0.166, 0.148);
      },
      1,
      0,
      -0.697,
    );
    // A broad, continuous ribbon rising out of the mouth of the plane.
    surface(
      ash,
      3,
      24,
      (u, v) => {
        const a = 2.68 * PI * v,
          r = 0.072 - 0.046 * v;
        return [-0.143 + cos(a) * r, 0.15 + 0.126 * v + sin(a) * r, (u - 0.5) * 0.124 + v * 0.145];
      },
      (u, v) => 0.94 + 0.31 * sin(2.68 * PI * v) + 0.17 * u,
    );
  }

  function shop() {
    tools();
    at(5.463, 0, 0.932, 0, () => {
      wood(plum, 0, 0.481, -0.289, 3.729, 0.838, 0.139);
      for (const x of [-1.766, -0.139, 1.749]) {
        wood(bark, x, 0.478, 0, 0.181, 0.968, 0.805);
        wood(oak, x, 0.422, 0.399, 0.139, 0.776, 0.052);
        for (const y of [0.163, 0.731]) button(walnut, x, y, 0.431, 0.033);
      }
      wood(walnut, -0.953, 0.442, 0.066, 1.509, 0.76, 0.664);
      for (const x of [-1.308, -0.592])
        for (const y of [0.291, 0.632]) drawer(x, y, 0.408, 0.675, 0.307, oak);
      wood(oak, 0.82, 0.14, 0.01, 1.749, 0.117, 0.799);
      for (let i = 0; i < 9; i++) {
        const x = (i % 5) * 0.324 + (i < 5 ? 0.145 : 0.299);
        at(
          x,
          i < 5 ? 0.356 : 0.632,
          0.086 + jitter(0.033),
          0,
          () => round(pick([bark, plum, walnut]), 0, 0, 0, 0.158 + jitter(0.006), 0.614, 2),
          1,
          PI / 2,
        );
      }
      wood(cherry, 0, 0.906, 0, 3.823, 0.194, 0.876, 0.073);
      const bench = contacts(
        [-1.363, -0.05, 0.734, 0.246, 0.76],
        [0.223, -0.055, 0.827, 0.27, 0.67],
        [1.419, 0.074, 0.233, 0.19, 0.88],
      );
      wood(
        amber,
        0,
        1.008,
        0,
        3.85,
        0.095,
        0.902,
        0.052,
        (x, z) => bench(x, z) * (0.86 + 0.53 * exp(-1.36 * (x + 0.38 * z - 0.51) ** 2)),
      );
      for (let i = 0; i < 7; i++)
        grain(jitter(1.375), 1.059, (i - 3) * 0.104, 0.859 + jitter(0.181), 0.016, i % 2 ? oak : ash, 1);
      // Face vise. The screw assembly is recessed so the bar clears row 2.
      panel(pine, -1.274, 0.928, 0.441, 0.611, 0.279, 0.068, 0.043);
      panel(teal, -1.274, 0.998, 0.461, 0.696, 0.113, 0.053, 0.027);
      button(steel, -1.274, 0.899, 0.474, 0.084, 0.054);
      at(
        -1.274,
        0.899,
        0.51,
        0,
        () => {
          disc(silver, 0, -0.066, 0, 0.019, 0.44, 0.02, 7);
          for (const y of [0.163, -0.289]) oval(gold, 0, y, 0, 0.039, 0.036, 0.035);
        },
        1,
        0,
        -0.831,
      );
      for (let i = 0; i < 3; i++) {
        const x = -1.283 + i * 0.026;
        wood(i === 1 ? oak : ash, x, 1.094 + i * 0.077, -0.058, 1.108 - i * 0.112, 0.076, 0.38);
      }
      for (const end of sides) wood(bark, -1.254 + end * 0.256, 1.171, -0.058, 0.061, 0.247, 0.399);
      wood(
        ash,
        0.309,
        1.102,
        -0.044,
        1.323,
        0.09,
        0.436,
        0.035,
        contacts([0.299, -0.076, 0.56, 0.152, 0.88]),
      );
      at(0.427, 1.147, -0.044, -0.134, plane);
      for (let i = 0; i < 8; i++)
        shaving(jitter(0.419) - 0.211, 1.061, 0.287 + jitter(0.046), 0.477 + random() * 0.42, random() * PI);
      disc(walnut, 1.484, 1.222, 0.078, 0.139, 0.328, 0.128);
      for (const h of [1.135, 1.336]) disc(brass, 1.484, h, 0.078, 0.146, 0.049);
      for (let i = -1; i <= 1; i++)
        at(
          1.483 + 0.051 * i,
          1.366,
          0.093,
          0,
          () => {
            disc([teal, gold, red][i + 1], 0, 0.091, 0, 0.027, 0.29, 0.027, 6);
            disc(ash, 0, 0.273, 0, 0.004, 0.077, 0.027, 6);
          },
          1,
          0,
          -i * 0.326,
        );
    });
    finish("Broad axe, chisels and the planing bench");
  }

  function kitchen() {
    at(8.003, 0, 0.861, 0, () => {
      // Two enamel doors over a recessed kick, proud metal pulls and a
      // child's drawing secured by a red magnet.
      wood(pine, 0, 0.128, 0, 0.811, 0.254, 0.781, 0.07);
      wood(deep, 0, 1.23, -0.066, 0.889, 2.244, 0.849, 0.099);
      for (const [y, h] of [
        [0.874, 1.449],
        [1.996, 0.741],
      ]) {
        wood(0x8fcfbd, 0, y, 0.039, 0.926, h, 0.876, 0.109);
        panel(0xb5e9ce, 0, y, 0.457, 0.924, h - 0.01, 0.103, 0.111);
        const u = y + (h > 1 ? 0.435 : -0.083);
        for (const d of [-0.147, 0.147]) button(steel, -0.327, u + d, 0.532, 0.052, 0.072);
        panel(silver, -0.327, u, 0.579, 0.078, 0.386, 0.07, 0.038);
      }
      panel(teal, 0.208, 2.191, 0.52, 0.287, 0.093, 0.039, 0.043);
      panel(ash, 0.208, 2.187, 0.546, 0.175, 0.029, 0.014, 0.009);
      at(
        0.115,
        1.259,
        0.523,
        0,
        () => {
          panel(milk, 0, 0, 0, 0.424, 0.514, 0.014, 0.011);
          panel(0x93cece, 0, 0, 0.013, 0.349, 0.344, 0.011, 0.009);
          button(gold, 0.081, 0.074, 0.026, 0.058, 0.012);
          cutout(
            0x528e47,
            [
              [-0.17, -0.158],
              [-0.17, -0.066],
              [-0.068, 0.083],
              [0.043, -0.066],
              [0.17, -0.02],
              [0.17, -0.158],
            ],
            0.036,
          );
          button(red, -0.052, 0.212, 0.031, 0.057, 0.066);
        },
        1,
        0,
        -0.129,
      );
      button(gold, -0.237, 1.952, 0.523, 0.074, 0.043);
      button(coral, 0.126, 1.817, 0.521, 0.053, 0.045);
      lathe(
        bark,
        0.017,
        2.372,
        0.023,
        [
          [0, 0.23],
          [0.151, 0.34],
          [0.224, 0.337],
        ],
        14,
        0.844,
      );
      for (const h of [2.484, 2.57]) disc(amber, 0.017, h, 0.023, 0.347, 0.037, 0.346, 14);
      for (let i = 0; i < 6; i++) {
        const x = 0.017 + 0.221 * sin((i * tau) / 6),
          z = 0.023 + 0.163 * cos((i * tau) / 6);
        oval(i % 2 ? red : gold, x, 2.643, z, 0.124, 0.13, 0.127);
      }
      oval(coral, 0.022, 2.765, 0.028, 0.144, 0.136, 0.141);
      foliage(0.022, 2.879, 0.028, 0.407, 5);
    });

    at(9.463, 0, 0.905, 0, () => {
      wood(pine, 0, 0.123, 0.014, 1.75, 0.228, 0.726);
      wood(deep, 0, 0.524, 0, 1.832, 0.784, 0.844);
      for (const s of sides) {
        panel(teal, s * 0.448, 0.511, 0.431, 0.866, 0.69, 0.071, 0.05);
        panel(deep, s * 0.448, 0.511, 0.465, 0.722, 0.548, 0.017, 0.023);
        panel(0x40957c, s * 0.448, 0.511, 0.478, 0.662, 0.497, 0.019, 0.025);
        pull(s * 0.102, 0.714, 0.48);
      }
      // Recessed porcelain sink with a rolled rim, brass taps and drain.
      wood(cherry, 0, 0.922, 0, 1.935, 0.089, 0.986);
      for (const s of sides) wood(linen, 0, 1.019, s * 0.379, 1.932, 0.132, 0.213, 0.053);
      wood(linen, -0.875, 1.02, 0, 0.172, 0.132, 0.658, 0.053);
      wood(linen, 0.563, 1.02, 0, 0.788, 0.132, 0.658, 0.053);
      wood(blue, -0.313, 0.968, 0, 1.006, 0.075, 0.622, 0.116);
      wood(0x95d4cb, -0.314, 1.003, 0, 0.863, 0.039, 0.458, 0.128);
      disc(steel, -0.247, 1.029, 0, 0.065, 0.019, 0.078);
      disc(pine, -0.247, 1.041, 0, 0.045, 0.008);
      for (const s of sides) {
        const x = -0.326 + 0.213 * s;
        disc(brass, x, 1.141, -0.347, 0.045, 0.122, 0.071);
        disc(gold, x, 1.207, -0.347, 0.067, 0.045, 0.074);
        disc(s > 0 ? red : blue, x, 1.234, -0.347, 0.039, 0.014);
      }
      line(
        brass,
        [
          [-0.327, 1.068, -0.365],
          [-0.327, 1.473, -0.357],
          [-0.327, 1.53, -0.133],
          [-0.327, 1.369, -0.093],
        ],
        0.046,
        12,
        8,
      );
      disc(gold, -0.327, 1.363, -0.093, 0.054, 0.097);
      for (let i = 0; i < 3; i++)
        lathe(
          i === 1 ? mint : milk,
          0.633,
          1.087 + i * 0.067,
          0.065,
          [
            [0, 0.126],
            [0.061, 0.222],
            [0.096, 0.238],
          ],
          14,
        );
      mug(0.621, 1.322, 0.076, red, 0.741);

      panel(0x83c9b9, 0, 1.31, -0.683, 1.832, 0.554, 0.085, 0.053);
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 0.255;
        cutout(
          milk,
          [
            [x, 1.394],
            [x - 0.074, 1.483],
            [x, 1.559],
            [x + 0.074, 1.483],
          ],
          -0.63,
        );
      }
      // Two well-used copper pans hang from the rail under the herb shelf.
      wood(bark, 0, 2.726, -0.484, 1.839, 0.139, 0.509);
      wood(amber, 0, 2.785, -0.45, 1.874, 0.07, 0.546);
      wood(brass, 0, 2.573, -0.465, 1.762, 0.062, 0.087);
      for (const [x, h, r] of [
        [-0.435, 1.991, 0.288],
        [0.204, 2.084, 0.224],
      ]) {
        panel(walnut, x, (2.573 + h) / 2, -0.381, 0.089, 2.626 - h, 0.092, 0.036);
        button(gold, x, 2.541, -0.349, 0.031);
        button(wine, x, h, -0.379, r, 0.157, 16);
        button(0xe06c36, x, h, -0.292, r * 0.957, 0.061, 16);
        button(0xffac65, x, h, -0.253, r * 0.721, 0.02, 16);
        button(0xc65629, x, h, -0.235, r * 0.633, 0.021, 16);
      }
      for (const x of [0.557, 0.741]) {
        disc(bark, x, 2.32, -0.374, 0.025, 0.524);
        oval(amber, x, 2.096, -0.371, 0.077, 0.115, 0.049);
      }
      for (const x of [-0.646, -0.239]) {
        disc(x < -0.5 ? mint : red, x, 2.982, -0.391, 0.16, 0.332, 0.158, 12);
        disc(linen, x, 2.981, -0.391, 0.162, 0.097, 0.162, 12);
        disc(amber, x, 3.16, -0.391, 0.17, 0.071, 0.175, 12);
        oval(brass, x, 3.206, -0.391, 0.062, 0.046, 0.062);
      }
      pot(0.382, 2.821, -0.381, 0.668, red);
      foliage(0.382, 3.086, -0.381, 1.007, 15);
      for (let i = 0; i < 3; i++) foliage(0.55 + i * 0.064, 3.003 - i * 0.189, -0.12, 0.488, 5, true);
    });
    finish("Enamel fridge • copper and porcelain");
  }

  function chair(s, z) {
    at(s * 0.717, 0, z, (-s * PI) / 2, () => {
      for (const t of sides) {
        const x = t * 0.248;
        disc(cherry, x, 0.223, 0.166, 0.046, 0.447, 0.039, 8);
        lathe(
          bark,
          x,
          0,
          -0.174,
          [
            [0, 0.038],
            [0.47, 0.052],
            [0.84, 0.041],
            [1.012, 0.055],
          ],
          8,
        );
        oval(gold, x, 1.021, -0.174, 0.053, 0.057, 0.053);
        disc(amber, x, 0.724, -0.174, 0.054, 0.043, 0.059, 8);
      }
      wood(cherry, 0, 0.444, 0, 0.599, 0.092, 0.472, 0.068);
      wood(red, 0, 0.517, 0, 0.574, 0.127, 0.459, 0.118);
      panel(wine, 0, 0.899, -0.174, 0.521, 0.279, 0.094, 0.078);
      panel(red, 0, 0.898, -0.196, 0.446, 0.216, 0.098, 0.069);
      line(
        coral,
        [
          [-0.268, 1.016, -0.16],
          [0, 1.073, -0.188],
          [0.268, 1.016, -0.16],
        ],
        0.051,
        8,
        8,
      );
      button(gold, 0, 0.924, -0.249, 0.043);
    });
  }

  // A little whittled wren faces its maker. Two wood species pick out the
  // tail and wings. The pencil pattern beside it shows the next wing blank.
  function wren() {
    round(walnut, 0, 0.067, 0, 0.335, 0.132);
    at(0, 0.159, 0, -0.878, () => {
      at(
        0,
        0.192,
        -0.221,
        0,
        () => {
          for (const s of [-1, 0, 1])
            wood(s ? cherry : oak, 0.062 * s, 0, 0, 0.066, 0.055, 0.354 - 0.042 * abs(s), 0.032);
        },
        1,
        0.719,
      );
      oval(amber, 0, 0.159, 0.003, 0.182, 0.187, 0.237, 11);
      oval(ash, 0, 0.136, 0.104, 0.154, 0.129, 0.159, 10);
      oval(amber, 0, 0.329, 0.147, 0.157, 0.154, 0.156, 12);
      at(0, 0.318, 0.341, 0, () => disc(bark, 0, 0, 0, 0.009, 0.143, 0.066, 6), 1, PI / 2);
      for (const s of sides) {
        oval(ink, s * 0.111, 0.366, 0.224, 0.033, 0.034, 0.033);
        oval(milk, s * 0.127, 0.383, 0.245, 0.012, 0.012, 0.012, 6);
        at(
          0.144 * s,
          0.203,
          -0.065,
          0,
          () => {
            oval(cherry, 0, 0, 0, 0.074, 0.105, 0.199, 10);
            for (const dz of [-0.08, -0.011, 0.064])
              line(
                amber,
                [
                  [s * 0.052, 0.051, dz + 0.044],
                  [s * 0.074, 0.012, dz],
                  [s * 0.055, -0.056, dz - 0.048],
                ],
                0.012,
                4,
                5,
              );
          },
          1,
          -0.225,
        );
      }
    });
  }
  function pattern() {
    wood(linen, 0, 0.014, 0, 0.594, 0.018, 0.437, 0.027);
    surface(milk, 4, 12, (u, v) => {
      const a = 1.819 * PI * v;
      return [0.596 * (u - 0.5), 0.071 - 0.061 * cos(a), -0.195 - 0.061 * sin(a)];
    });
    line(
      bark,
      [
        [-0.204, 0.033, -0.062],
        [0, 0.033, -0.116],
        [0.144, 0.033, -0.022],
        [0.061, 0.033, 0.086],
        [-0.204, 0.033, -0.062],
      ],
      0.009,
      14,
      5,
    );
    for (let i = 0; i < 3; i++)
      line(
        oak,
        [
          [0.025 - i * 0.043, 0.033, 0.056 - i * 0.025],
          [0.066 - i * 0.043, 0.033, -0.009 - i * 0.025],
        ],
        0.009,
        1,
        5,
      );
    at(
      0,
      0.048,
      0.157,
      0.09,
      () => {
        disc(red, 0, 0, 0, 0.023, 0.523, 0.023, 6);
        disc(ash, 0, -0.294, 0, 0.023, 0.071, 0.003, 6);
        disc(gold, 0, 0.226, 0, 0.026, 0.041, 0.026, 6);
      },
      1,
      0,
      -PI / 2,
    );
  }
  function table() {
    // The three chair sprites are passable. Slide the seats into the actual
    // solid square (7.5..9.5, 3.5..5.5), including the one by the Cutter.
    at(8.5, 0, 4.5, 0, () => {
      chair(-1, 0.474);
      for (const s of sides) {
        chair(1, s * 0.474);
        const z = s * 0.681;
        wood(bark, 0, 0.114, z, 1.258, 0.145, 0.169, 0.055);
        wood(cherry, 0, 0.715, z, 1.326, 0.173, 0.145);
        for (const t of sides) {
          const x = t * 0.472;
          lathe(
            oak,
            x,
            0,
            z,
            [
              [0, 0.083],
              [0.184, 0.093],
              [0.245, 0.114],
              [0.41, 0.069],
              [0.617, 0.105],
              [0.756, 0.106],
            ],
            8,
          );
          for (const h of [0.252, 0.565]) disc(amber, x, h, z, 0.117, 0.046, 0.111, 8);
          button(brass, x, 0.723, z + 0.076, 0.039);
        }
      }
      wood(walnut, 0, 0.325, 0, 0.122, 0.119, 1.728);
      for (const s of sides) wood(oak, 0, 0.325, 0.683 * s, 0.969, 0.166, 0.11);
      wood(cherry, 0, 0.809, 0, 1.456, 0.155, 1.854, 0.144);
      // Four flitches and contrasting butterfly keys across the centre joint.
      const light = contacts(
        [-0.214, -0.142, 0.404, 0.378, 0.96],
        [-0.511, -0.705, 0.162, 0.146, 0.9],
        [0.311, -0.57, 0.362, 0.268, 0.61],
        [-0.465, 0.428, 0.219, 0.304, 0.79],
        [-0.135, 0.569, 0.371, 0.101, 0.56],
        [0.377, 0.419, 0.143, 0.345, 0.7],
      );
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * 0.375;
        wood(
          [oak, 0xe9a55b, amber, 0xd5914e][j],
          x,
          0.911,
          0,
          0.375,
          0.113,
          1.894,
          j === 0 || j === 3 ? 0.092 : 0.025,
          (u, v) =>
            light(u, v) *
            (0.89 + 0.41 * exp(-5 * (u + 0.38 * v + 0.16) ** 2) + 0.072 * sin(43 * u + sin(v * 6))),
        );
        for (let k = 0; k < 3; k++) {
          at(x + (k - 1) * 0.1, 0.97, jitter(0.46), PI / 2, () =>
            grain(0, 0, 0, 0.69 + jitter(0.169), 0.013, k === 1 ? oak : ash, 0.892),
          );
        }
      }
      for (const s of sides) {
        at(
          0,
          0.974,
          s * 0.787,
          0,
          () =>
            cutout(
              bark,
              [
                [-0.097, -0.066],
                [0, -0.031],
                [0.097, -0.066],
                [0.097, 0.066],
                [0, 0.031],
                [-0.097, 0.066],
              ],
              0,
            ),
          1,
          -PI / 2,
        );
      }
      at(-0.171, 0.971, -0.127, 0, wren);
      at(0.337, 0.971, -0.535, -0.17, pattern);
      // Mallet, carving gouge and a curl still on the blade.
      at(-0.133, 1.058, 0.562, -0.416, () => {
        at(
          0,
          0,
          0,
          0,
          () => {
            lathe(
              bark,
              0,
              0,
              0,
              [
                [-0.46, 0.04],
                [-0.319, 0.043],
                [-0.19, 0.058],
                [-0.107, 0.037],
                [0.041, 0.031],
                [0.164, 0.059],
                [0.231, 0.056],
                [0.285, 0.082],
                [0.327, 0.053],
              ],
              10,
            );
            disc(amber, 0, -0.153, 0, 0.049, 0.039, 0.058);
            disc(gold, 0, 0.222, 0, 0.069, 0.042, 0.066, 8);
          },
          1,
          0,
          -PI / 2,
        );
        wood(ash, -0.321, 0.028, 0, 0.225, 0.219, 0.438, 0.048);
        for (const s of sides) {
          wood(cherry, -0.321, 0.028, s * 0.133, 0.234, 0.235, 0.038);
          wood(walnut, -0.321, 0.028, s * 0.223, 0.207, 0.198, 0.046, 0.036);
        }
        // Through tenon with a contrasting wedge driven across the grain.
        wood(bark, -0.321, 0.139, 0, 0.086, 0.018, 0.141, 0.015);
        wood(amber, -0.321, 0.148, 0, 0.017, 0.014, 0.126, 0.006);
      });
      at(0.406, 1.036, 0.335, 0.29, () => {
        at(
          0,
          0,
          0,
          0,
          () => {
            lathe(
              red,
              0,
              0,
              0,
              [
                [0, 0.046],
                [0.077, 0.057],
                [0.115, 0.042],
                [0.203, 0.069],
                [0.292, 0.073],
                [0.345, 0.052],
              ],
              10,
            );
            disc(wine, 0, 0.318, 0, 0.066, 0.028, 0.073);
            disc(amber, 0, 0.351, 0, 0.041, 0.021, 0.056);
            disc(gold, 0, 0.025, 0, 0.052, 0.069);
          },
          1,
          PI / 2,
        );
        // The fluted iron opens out from the ferrule to a crescent bevel.
        const flute = (u, v, t) => {
          const a = (u - 0.5) * 2.52,
            r = 0.032 + 0.031 * v + 0.009 * t;
          return [r * sin(a), 0.005 - r * cos(a), -0.314 * v - 0.018 * v * cos(a) + 0.015 * t * v];
        };
        surface(
          steel,
          8,
          4,
          (u, v) => flute(u, v, 0),
          (u, v) => 0.67 + 0.6 * u + 0.22 * v,
        );
        surface(blue, 8, 4, (u, v) => flute(1 - u, v, 1));
        surface(silver, 8, 1, (u, v) => flute(u, 1, 1 - v));
        for (const edge of [0, 1]) surface(silver, 1, 4, (u, v) => flute(edge, v, edge ? u : 1 - u));
      });
      for (const [x, z, a] of [
        [0.269, 0.012, 0.98],
        [0.16, 0.227, 0],
        [0.014, 0.302, 1.29],
        [-0.209, 0.272, 0.84],
        [-0.562, -0.24, 0.246],
        [0.533, -0.144, 1.5],
      ])
        shaving(x, 0.971, z, 0.746, a);
      mug(-0.468, 0.971, -0.698, teal, 0.932);
    });
    // Thin chips dropped on the boards, flat enough for both approaches.
    for (const [x, z, yaw] of [
      [7.819, 5.719, -0.5],
      [8.02, 5.612, 0.942],
      [8.137, 5.764, 0.26],
      [8.088, 5.899, -0.319],
      [9.212, 5.611, 1.9],
    ]) {
      at(x, 0, z, yaw, () => {
        grain(0, -0.003, 0.01, 0.169, 0.055, 0xb8753c, ground);
        surface(
          ash,
          5,
          1,
          (u, v) => [(u - 0.5) * 0.151, 0.002 + 0.021 * sin(u * PI), 0.012 - v * (0.013 + 0.033 * u)],
          (u, v) => 0.72 + 0.24 * sin(PI * u) + 0.14 * v,
        );
      });
    }
    finish("Three tucked chairs • the wren in progress");
  }

  boards();
  apron();
  tapestry();
  shell();
  windowBay();
  trees();
  library();
  shop();
  kitchen();
  table();
}
