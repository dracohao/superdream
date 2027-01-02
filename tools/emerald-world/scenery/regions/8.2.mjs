// Petalburg City · House 1. The girl dreams of a journey. The man at the
// table remembers crossing the mountains and the sea.
export const name = "Petalburg City House 1";
export const indoor = true;
export const actors = { 1: 1, 2: 8 };

const { PI, sin, cos, abs, min, max, hypot, exp } = Math;
const tau = PI * 2,
  sides = [-1, 1];
export const colors = {
  ink: 0x29283e,
  plum: 0x542d39,
  walnut: 0x753d33,
  cherry: 0xa84f30,
  oak: 0xc87839,
  honey: 0xe99f4a,
  wheat: 0xffcc77,
  cream: 0xffe8b2,
  white: 0xfff5da,
  brass: 0xe18c30,
  gold: 0xffbd39,
  wine: 0x98273c,
  red: 0xd73735,
  coral: 0xff6b43,
  fir: 0x164655,
  jade: 0x22847a,
  mint: 0x85d6ab,
  grass: 0x73b942,
  blue: 0x3285ad,
};
const {
  ink,
  plum,
  walnut,
  cherry,
  oak,
  honey,
  wheat,
  cream,
  white,
  brass,
  gold,
  wine,
  red,
  coral,
  fir,
  jade,
  mint,
  grass,
  blue,
} = colors;

// Short-range contact shade for the shelving, carved edges and cloth folds.
// Rasterise the furnished room once, then sample the hemisphere at each
// vertex. Only the resulting RGB travels to the phone.
function shadeRoom(T, root) {
  const scale = 24,
    width = 312,
    height = 120,
    plane = width * height;
  const field = new Uint8Array(plane * 256);
  const cell = (x, y, z) => Math.floor(x) + width * Math.floor(y) + plane * Math.floor(z);
  const a = new T.Vector3(),
    b = a.clone(),
    c = a.clone();
  const offset = new T.Vector3(42, 18, 24);
  const point = (v, p, i) => v.fromBufferAttribute(p, i).multiplyScalar(scale).add(offset);
  for (const { geometry: g } of root.children) {
    const p = g.attributes.position,
      ids = g.index.array;
    for (let i = 0; i < ids.length; i += 3) {
      point(a, p, ids[i]);
      point(b, p, ids[i + 1]);
      point(c, p, ids[i + 2]);
      if (max(a.y, b.y, c.y) < offset.y + 1) continue;
      const rows = Math.ceil(max(a.distanceTo(c), b.distanceTo(c)) * 1.44);
      const cols = Math.ceil(a.distanceTo(b) * 1.44);
      b.sub(a);
      c.sub(a);
      for (let j = 0; j <= rows; j++) {
        const v = j / rows,
          count = Math.ceil(cols * (1 - v));
        const step = count ? (1 - v) / count : 0;
        for (let t = 0; t <= count; t++) {
          const u = t * step;
          field[cell(a.x + u * b.x + v * c.x, a.y + u * b.y + v * c.y, a.z + u * b.z + v * c.z)] = 1;
        }
      }
    }
  }
  const sky = Array.from({ length: 48 }, (_, i) => {
    const y = (i + 0.5) / 24 - 1,
      r = Math.sqrt(1 - y * y);
    return new T.Vector3(cos(2.4 * i) * r, y, sin(2.4 * i) * r);
  });
  for (const { geometry: g } of root.children) {
    const { position, normal, color } = g.attributes;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) < -0.02) continue;
      b.fromBufferAttribute(normal, i);
      point(a, position, i).addScaledVector(b, 0.93);
      let hits = 0;
      for (const d of sky) {
        const weight = b.dot(d);
        if (weight <= 0) continue;
        for (let t = 1; t < 15; t++) {
          const y = a.y + t * d.y;
          if (y < offset.y || field[cell(a.x + d.x * t, y, a.z + d.z * t)]) {
            hits += weight * (1 - t / 15) ** 1.6;
            break;
          }
        }
      }
      const k = min(0.55, hits * 0.068);
      color.setXYZ(
        i,
        color.getX(i) * (1 - k),
        color.getY(i) * (1 - k * 0.95),
        color.getZ(i) * (1 - k * 0.74),
      );
    }
  }
}

// The two houses use the same cutaway joinery. Keep local coordinates for
// small fittings, then bake a single indexed surface per furnishing.
export function cottage({ T, root, map, random }, { trim, fire, wall, pine, stove, linen }) {
  const pick = (a) => a[Math.floor(random() * a.length)];
  const tint = (c, k) => new T.Color(c).multiplyScalar(k);
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.81 });
  let positions = [],
    normals = [],
    rgb = [],
    indices = [];
  const p = new T.Vector3(),
    n = new T.Vector3(),
    color = new T.Color();
  let origin = new T.Vector3(),
    rotation = new T.Quaternion();
  function at(x, y, z, draw, yaw = 0, pitch = 0, roll = 0) {
    const o = origin,
      q = rotation;
    origin = new T.Vector3(x, y, z).applyQuaternion(q).add(o);
    rotation = q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, "YXZ")));
    draw();
    origin = o;
    rotation = q;
  }
  const top = (x, y, z, draw, yaw) => at(x, y, z, draw, yaw, -PI / 2);
  function finish(name) {
    const g = new T.BufferGeometry();
    for (const [key, data] of Object.entries({ position: positions, normal: normals, color: rgb }))
      g.setAttribute(key, new T.Float32BufferAttribute(data, 3));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.name = name;
    root.add(mesh);
    positions = [];
    normals = [];
    rgb = [];
    indices = [];
  }
  function vertex(x, y, z, nx, ny, nz, c, k = 1) {
    const id = positions.length / 3;
    p.set(x, y, z).applyQuaternion(rotation).add(origin);
    n.set(nx, ny, nz).normalize().applyQuaternion(rotation);
    positions.push(p.x, p.y, p.z);
    normals.push(n.x, n.y, n.z);
    color.set(c);
    const shade = k * (0.86 + 0.14 * n.y + 0.045 * n.z) * (p.y > 0.04 ? 0.77 + 0.23 * min(1, p.y * 2.4) : 1);
    const heat = max(0, 1 - 0.52 * ((p.x - fire) ** 2 + (p.z - 0.92) ** 2 + (p.y - 0.53) ** 2)) ** 2;
    rgb.push(color.r * shade + heat * 0.35, color.g * shade + heat * 0.067, color.b * (0.14 + 0.86 * shade));
    return id;
  }
  function quad(a, b, c, d) {
    indices.push(a, b, c, a, c, d);
  }
  function strip(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      quad(a[i], a[j], b[j], b[i]);
    }
  }
  function fan(center, ring, down = false) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i],
        b = ring[(i + 1) % ring.length];
      indices.push(center, down ? b : a, down ? a : b);
    }
  }
  function surface(cols, rows, sample, flat, capEnds = false) {
    const v = [],
      shades = [],
      ix = [],
      base = positions.length / 3;
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [x, y, z, c, k] = sample(i / cols, j / rows, i, j);
        v.push(x, y, z);
        shades.push([c, k]);
        if (i && j) {
          const a = j * (cols + 1) + i,
            b = a - cols - 1;
          ix.push(b - 1, b, a, b - 1, a, a - 1);
        }
      }
    const g = new T.BufferGeometry();
    if (!flat) {
      g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
      g.setIndex(ix);
      g.computeVertexNormals();
    }
    for (let i = 0; i < shades.length; i++) {
      if (flat) n.set(...flat);
      else n.fromBufferAttribute(g.attributes.normal, i);
      vertex(v[3 * i], v[3 * i + 1], v[3 * i + 2], n.x, n.y, n.z, ...shades[i]);
    }
    for (const i of ix) indices.push(base + i);
    // Close the last latitude without pinching a whole row to zero area.
    if (capEnds)
      for (const sign of sides) {
        const start = sign < 0 ? 0 : (cols + 1) * rows;
        const rim = Array.from({ length: cols }, (_, i) => base + start + i);
        fan(vertex(0, v[3 * start + 1], 0, 0, sign, 0, shades[start][0]), rim, sign < 0);
      }
  }
  function ring(w, d, r, steps) {
    const a = [];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j <= steps; j++) {
        const t = ((i + j / steps) * PI) / 2,
          u = sin(t),
          v = cos(t);
        a.push([
          (i < 2 ? 1 : -1) * (w / 2 - r) + r * u,
          (i === 0 || i === 3 ? 1 : -1) * (d / 2 - r) + r * v,
          u,
          v,
        ]);
      }
    return a;
  }
  // Eased edges on board ends, turned lips and mouldings catch the field key.
  function wood(c, x, y, z, w, h, d, r = 0.037) {
    r = min(r, 0.48 * w, 0.48 * d);
    const perimeter = ring(w, d, r, r > 0.105 ? 3 : 1),
      b = min(0.43 * h, r * 0.72, 0.048);
    const row = (dy, t, ny, k) =>
      perimeter.map(([a, f, u, v]) =>
        vertex(x + a - t * u, y + dy, z + f - t * v, ny ? 0 : u, ny, ny ? 0 : v, c, k),
      );
    const bottom = row(-h / 2, b, -1, 0.68),
      lo = row(-h / 2 + b, 0, 0, 0.81);
    const hi = row(h / 2 - b, 0, 0, 1),
      lid = row(h / 2, b, 1, 1.08);
    strip(bottom, lo);
    strip(lo, hi);
    strip(hi, lid);
    fan(vertex(x, y - h / 2, z, 0, -1, 0, c, 0.68), bottom, true);
    fan(vertex(x, y + h / 2, z, 0, 1, 0, c), lid);
  }
  const panel = (c, x, y, z, w, h, d, r) => at(x, y, z, () => wood(c, 0, 0, 0, w, d, h, r), 0, PI / 2);
  function turn(x, y, z, profile, count = 12) {
    const directions = Array.from({ length: count }, (_, i) => [
      sin((i * tau) / count),
      cos((i * tau) / count),
    ]);
    for (let i = 1; i < profile.length; i++) {
      const [a, r] = profile[i - 1],
        [b, s, c] = profile[i];
      const row = (dy, t, k) =>
        directions.map(([u, v]) =>
          vertex(x + t * u, y + dy, z + t * v, u * (b - a), r - s, v * (b - a), c, k),
        );
      strip(row(a, r, 0.89), row(b, s, 1.06));
    }
    for (const side of sides) {
      const [h, r, c = profile[1][2]] = side < 0 ? profile[0] : profile.at(-1);
      fan(
        vertex(x, y + h, z, 0, side, 0, c),
        directions.map(([u, v]) => vertex(x + r * u, y + h, z + r * v, 0, side, 0, c)),
        side < 0,
      );
    }
  }
  const disk = (c, x, y, z, r, h, m = 12) =>
    turn(
      x,
      y,
      z,
      [
        [-h / 2, r],
        [h / 2, r, c],
      ],
      m,
    );
  function orb(c, x, y, z, w, h = w, d = w, count = 8) {
    const rings = Math.ceil(count * 0.55);
    let last;
    for (let i = 1; i < rings; i++) {
      const a = (PI * i) / rings - PI / 2,
        v = sin(a);
      const row = Array.from({ length: count }, (_, j) => {
        const u = sin((tau * j) / count) * cos(a),
          t = cos((tau * j) / count) * cos(a);
        return vertex(x + u * w, y + v * h, z + d * t, u / w, v / h, t / d, c, 0.95 + 0.18 * v);
      });
      if (last) strip(last, row);
      else fan(vertex(x, y - h, z, 0, -1, 0, c, 0.68), row, true);
      last = row;
    }
    fan(vertex(x, y + h, z, 0, 1, 0, c, 1.13), last);
  }
  function curve(c, r, points, m = points.length * 2) {
    const path = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)));
    const g = new T.TubeGeometry(path, m, r, 6),
      base = positions.length / 3;
    const { position, normal } = g.attributes;
    for (let i = 0; i < position.count; i++)
      vertex(
        position.getX(i),
        position.getY(i),
        position.getZ(i),
        normal.getX(i),
        normal.getY(i),
        normal.getZ(i),
        c,
      );
    for (const i of g.index.array) indices.push(base + i);
  }
  // Inlaid artwork in the local XY plane, or on a tabletop via top().
  function paint(c, points, z = 0) {
    const tris = T.ShapeUtils.triangulateShape(
      points.map((a) => new T.Vector2(...a)),
      [],
    );
    const base = positions.length / 3;
    for (const [i, [x, y]] of points.entries()) vertex(x, y, z, 0, 0, 1, Array.isArray(c) ? c[i] : c);
    for (const [a, b, d] of tris) indices.push(base + a, base + b, base + d);
  }
  function rect(c, x, y, z, w, h, r = 0) {
    if (r) {
      const outline = ring(w, h, min(w * 0.48, h * 0.48, r), r > 0.13 ? 5 : 2);
      fan(
        vertex(x, y, z, 0, 0, 1, c),
        outline.map(([a, b]) => vertex(x + a, y - b, z, 0, 0, 1, c)),
      );
    } else {
      const a = vertex(x - w / 2, y - h / 2, z, 0, 0, 1, c);
      vertex(x + w / 2, y - h / 2, z, 0, 0, 1, c);
      vertex(x + w / 2, y + h / 2, z, 0, 0, 1, c);
      vertex(x - w / 2, y + h / 2, z, 0, 0, 1, c);
      quad(a, a + 1, a + 2, a + 3);
    }
  }
  function circle(c, x, y, z, r, inner = 0, count = r > 0.13 ? 24 : 12) {
    const row = (t) =>
      Array.from({ length: count }, (_, i) =>
        vertex(x + t * cos((i * tau) / count), y + t * sin((i * tau) / count), z, 0, 0, 1, c),
      );
    if (inner) strip(row(r), row(inner));
    else fan(vertex(x, y, z, 0, 0, 1, c), row(r));
  }
  function stroke(c, z, w, points) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [a, b] = points[i];
      const t = (w * 0.5) / hypot(a - x, b - y),
        u = (b - y) * t,
        v = (x - a) * t;
      const k = vertex(x + u, y + v, z, 0, 0, 1, c);
      vertex(a + u, b + v, z, 0, 0, 1, c);
      vertex(a - u, b - v, z, 0, 0, 1, c);
      vertex(x - u, y - v, z, 0, 0, 1, c);
      quad(k, k + 1, k + 2, k + 3);
    }
  }

  const south = map.height - 0.5,
    mid = (map.width - 1) / 2;
  const gate = (map.warps[0].x + map.warps[1].x) / 2;
  const windows = [],
    shadows = [];
  for (let x = 0; x < map.width; x++) {
    const tile = map.tile(x, 0);
    if (tile === 0x206 || tile === 0x207) windows.push(x);
    for (let z = 2; z < map.height; z++) if (map.solid(x, z)) shadows.push([x, z]);
  }
  // The tree tops at (8,1) and (9,1) are passable but isolated behind
  // the pots. Cut the wall back here without adding a route into the recess.
  const recess = (x) => !map.solid(x, 1);
  function daylight(x, z) {
    const north = recess(Math.round(x)) ? 0.33 : 1.22;
    const edge = max(0, min(x + 0.5, map.width - 0.5 - x, south + 0.08 - z, z - north));
    let shade = 1 - 0.57 * exp(-edge * 4);
    for (const [a, b] of shadows) {
      const d = hypot(max(0, abs(x - a) - 0.29), max(0, abs(z - b) - 0.29));
      shade = min(shade, 1 - 0.66 * exp(-d * d * 5.9));
    }
    let sun = 0.78 + 0.076 * sin(x * 1.4 + z * 0.84) + 0.046 * sin(4 * x - z * 2.2);
    for (const win of windows) {
      const u = x - win + 0.39 * (z - 0.48),
        v = z - 4.04;
      const panes = exp(-((u / 1.0) ** 8) - (v / 1.73) ** 8);
      sun +=
        0.26 * exp(-u * u * 0.6 - v * v * 0.15) +
        panes * (1 - 0.88 * exp(-94 * u * u)) * (1 - 0.88 * exp(-48 * v * v)) * 0.9;
    }
    const v = south - z,
      u = x - gate - 0.31 * v;
    sun += 0.47 * exp(-((u / 1.06) ** 6) - v * v * 0.22) + 0.38 * exp(-((x - fire) ** 2) - (z - 1.24) ** 2);
    return sun * shade;
  }
  function boards() {
    const depth = south + 0.19,
      zc = (south - 0.09) * 0.5;
    wood(ink, mid, -0.34, zc, 10.819, 0.52, depth + 0.173, 0.21);
    wood(walnut, mid, -0.22, zc, 10.764, 0.35, depth + 0.123, 0.19);
    wood(honey, mid, -0.27, zc, 10.79, 0.046, depth + 0.146, 0.19);
    wood(plum, mid, -0.067, zc, 10.72, 0.104, depth, 0.12);
    const rows = Math.round((south - 0.24) / 0.416),
      step = (south - 0.24) / rows;
    for (let i = 0; i < rows; i++) {
      const z = south - (i + 0.5) * step;
      for (let left = -0.5; left < 9.49;) {
        let right = left + 1.79 + random() * 2.58;
        if (right > 8.84) right = 9.5;
        const span = right - left,
          intervals = Math.ceil(span * 7),
          c = pick(pine);
        const grain = random() * 5;
        surface(
          intervals + 2,
          6,
          (u, v, j, k) => {
            const x =
              j === 0
                ? left
                : j === intervals + 2
                  ? right
                  : left + 0.016 + ((span - 0.032) * (j - 1)) / intervals;
            const f = z + step * [0.5, 0.463, 0.252, 0, -0.252, -0.463, -0.5][k];
            const edge = !j || !k || j === intervals + 2 || k === 6;
            const l = 1 + 0.066 * cos(x * 1.5 + grain + f * 49) + 0.024 * sin(grain + f * 18 + x * 5);
            return [x, edge ? -0.011 : 0, f, c, daylight(x, f) * l * (edge ? 0.58 : k === 1 ? 1.12 : 1)];
          },
          [0, 1, 0],
        );
        // Thin, tapered strands follow a knot instead of tiling a wood texture.
        const x = left + span * (0.25 + random() * 0.5),
          r = 0.055 + random() * 0.084;
        if (random() < 0.23) {
          surface(
            12,
            1,
            (u, v) => {
              const a = x + r * (0.55 + 0.45 * v) * cos(u * tau),
                b = z + (0.015 + 0.017 * v) * sin(u * tau);
              return [a, 0.002, b, oak, daylight(a, b)];
            },
            [0, 1, 0],
          );
        }
        for (const s of sides) {
          const len = span * (0.25 + 0.24 * random());
          surface(
            6,
            1,
            (u, v) => {
              const a = x + len * (u - 0.5),
                b = z + s * (0.06 + 0.034 * sin(PI * u) ** 3) + (0.5 - v) * (0.004 + 0.014 * sin(PI * u));
              return [a, 0.003, b, s === 1 ? honey : wheat, daylight(a, b) * 0.96];
            },
            [0, 1, 0],
          );
        }
        left = right;
      }
    }
    finish("Planed pine · afternoon light");
  }
  function walls() {
    wood(walnut, mid, 1.52, 0.066, 10.54, 3.23, 0.44, 0.077);
    surface(
      60,
      13,
      (u, v) => {
        const x = -0.5 + 10 * u,
          y = 3.06 * v;
        let light = 0.85 - 0.29 * Math.pow(v, 12);
        for (const a of windows) light += 0.49 * exp(-((x - a) ** 2) * 0.64 - (y - 1.9) ** 2);
        return [x, y, 0.296, wall, light];
      },
      [0, 0, 1],
    );
    wood(fir, mid, 0.523, 0.301, 10, 1.061, 0.029);
    for (let i = 0; i < 26; i++)
      wood(
        tint(trim, 0.84 + 0.24 * random()),
        -0.5 + ((i + 0.5) * 10) / 26,
        0.524,
        0.339,
        0.377,
        1.06,
        0.074,
        0.022,
      );
    for (const [c, y, z, w, h, d] of [
      [walnut, 0.105, 0.4, 10, 0.21, 0.17],
      [honey, 0.23, 0.41, 10, 0.058, 0.13],
      [fir, 0.972, 0.408, 10, 0.129, 0.121],
      [honey, 1.06, 0.416, 10, 0.071, 0.147],
      [walnut, 2.974, 0.421, 10.44, 0.195, 0.259],
      [oak, 3.08, 0.29, 10.63, 0.152, 0.613],
      [fir, 3.196, 0.258, 10.71, 0.137, 0.769],
      [trim, 3.274, 0.27, 10.76, 0.08, 0.771],
      [wheat, 3.31, 0.591, 10.73, 0.034, 0.078],
    ])
      wood(c, mid, y, z, w, h, d);
    // The raised tie beam is also seen from above as the camera follows
    // a player north. Expose the ends of the rafters and brass pegs.
    wood(fir, mid, 3.338, 0.16, 10.683, 0.08, 0.327, 0.062);
    wood(0x409384, mid, 3.379, 0.164, 10.67, 0.043, 0.279, 0.059);
    for (let j = -3; j <= 3; j++) {
      const x = mid + 1.694 * j;
      wood(walnut, x, 3.369, 0.243, 0.189, 0.136, 0.798, 0.046);
      wood(oak, x, 3.44, 0.243, 0.173, 0.048, 0.807, 0.032);
      disk(gold, x, 3.47, 0.406, 0.052, 0.024, 8);
    }
    for (const s of sides) {
      const x = mid + 5.196 * s;
      wood(cherry, x, 1.59, 0.325, 0.322, 3.23, 0.51);
      wood(oak, x, 1.289, 0.664, 0.269, 2.51, 0.287);
      wood(honey, x, 0.79, 0.903, 0.247, 1.49, 0.25);
      const d = south - 0.26;
      wood(fir, x, 0.163, d / 2 + 0.31, 0.27, 0.49, d, 0.07);
      wood(trim, x, 0.393, d / 2 + 0.31, 0.266, 0.128, d);
      wood(honey, x, 0.484, d / 2 + 0.31, 0.289, 0.101, d);
      wood(wheat, x, 0.536, d / 2 + 0.31, 0.153, 0.031, d);
      for (const z of [1.31, south * 0.55, south - 0.071]) {
        wood(walnut, x, 0.316, z, 0.33, 0.729, 0.327, 0.057);
        wood(brass, x, 0.559, z, 0.346, 0.064, 0.345);
        wood(oak, x, 0.69, z, 0.38, 0.123, 0.38);
        disk(fir, x, 0.757, z, 0.118, 0.031, 8);
        disk(gold, x, 0.781, z, 0.075, 0.021, 8);
      }
      const a = s < 0 ? -0.56 : gate + 1,
        b = s < 0 ? gate - 1 : 9.56;
      wood(fir, (a + b) / 2, 0.036, south + 0.105, b - a, 0.188, 0.178);
      wood(oak, (a + b) / 2, 0.132, south + 0.109, b - a, 0.101, 0.204);
      wood(wheat, (a + b) / 2, 0.187, south + 0.108, b - a, 0.024, 0.095);
    }
    finish("Cedar rafters and glazed wainscot");
  }
  function threshold() {
    wood(oak, gate, -0.088, south + 0.074, 2.03, 0.175, 0.27);
    top(gate, 0.006, south - 0.467, () => {
      rect(wine, 0, 0, 0, 1.98, 0.882, 0.107);
      rect(wheat, 0, 0, 0.004, 1.92, 0.824, 0.093);
      rect(0xe74c2e, 0, 0, 0.008, 1.84, 0.751, 0.065);
      for (const s of sides) {
        rect(cream, s * 0.786, 0, 0.012, 0.035, 0.711);
        for (let i = -4; i <= 4; i++) rect(honey, s * 0.949, 0.078 * i, 0.014, 0.101, 0.028);
        for (let i = -1; i <= 1; i++) {
          const x = s * 0.564,
            y = i * 0.206;
          paint(
            i ? wheat : cream,
            [
              [x - 0.088, y],
              [x, y + 0.069],
              [x + 0.088, y],
              [x, y - 0.069],
            ],
            0.014,
          );
        }
      }
      for (const v of [0.153, -0.012])
        stroke(cream, 0.016, 0.07, [
          [-0.294, v],
          [0, v - 0.152],
          [0.294, v],
        ]);
    });
    finish("Both Petalburg return tiles");
  }

  // Fold the foliage along the midrib. The taller sprays curl back over
  // the older leaves, with pale young growth in the centre.
  function spray(x, y, z, size, count = 18) {
    for (let j = 0; j < count; j++) {
      const f = j / count,
        reach = (0.51 - 0.28 * f) * size,
        h = size * (0.57 * f - 0.18 + 0.15 * random());
      const c = pick(f > 0.65 ? [0xb8df4c, 0x7eca47, 0x85bf32] : [0x278054, 0x4fb746, 0x399737, grass]);
      at(
        x,
        y,
        z,
        () => {
          surface(2, 5, (u, v) => {
            const w = size * (0.008 + 0.118 * sin(v * PI) ** 0.76);
            return [
              (u * 2 - 1) * w,
              h * v + size * 0.235 * sin(PI * v) - abs(u - 0.5) * w * 0.71,
              -reach * v,
              c,
              (0.56 + 0.54 * v) * (u === 0.5 ? 1.27 : 0.92),
            ];
          });
        },
        2.4 * j,
      );
    }
  }
  function bloom(x, y, z, r, c) {
    for (let j = 0; j < 5; j++) {
      const t = (tau * j) / 5;
      orb(
        c,
        x + 0.62 * r * cos(t),
        y + 0.46 * r * sin(t),
        z - 0.38 * r * sin(t),
        0.52 * r,
        0.443 * r,
        0.454 * r,
        6,
      );
    }
    orb(gold, x, y + 0.19 * r, z + 0.2 * r, 0.414 * r, 0.376 * r, 0.376 * r, 6);
  }
  function plant(x, y, z, c) {
    at(x, y, z, () => {
      turn(0, 0, 0, [
        [0, 0.146],
        [0.035, 0.17, fir],
        [0.263, 0.227, c],
        [0.299, 0.232, cream],
        [0.34, 0.244, c],
        [0.358, 0.188, brass],
        [0.337, 0.181, plum],
      ]);
      spray(0, 0.34, 0, 0.931, 14);
      for (let i = 0; i < 3; i++) {
        const dx = (i - 1) * 0.146,
          h = i === 1 ? 0.889 : 0.727;
        curve(
          jade,
          0.013,
          [
            [0, 0.364, 0],
            [dx, 0.602, 0.04],
            [dx, h, 0.102],
          ],
          4,
        );
        bloom(dx, h, 0.102, 0.102, i === 1 ? white : coral);
      }
    });
  }

  function window(x) {
    const pair = map.tile(x, 0) === 0x206,
      cloth = pair ? 0xff764a : 0xffcb48;
    const glass = new T.Color(0x68ceff);
    at(pair ? x : x - 0.179, 0, 0.32, () => {
      panel(walnut, 0, 1.964, 0.036, 1.99, 1.83, 0.132, 0.106);
      surface(
        8,
        6,
        (u, v) => [
          (u - 0.5) * 1.758,
          1.151 + v * 1.592,
          0.107,
          glass.clone().lerp(new T.Color(0xfffcca), 1 - v * v),
          1.79,
        ],
        [0, 0, 1],
      );
      // Distant hill, treetops, then the bright bevels of the four panes.
      for (let j = 0; j < 2; j++)
        surface(
          24,
          1,
          (u, v) => {
            const h = 0.882 - j * 0.225 + 0.087 * sin(6 * u + x) + 0.084 * cos(u * 11 + j * 3);
            return [
              (u - 0.5) * 1.758,
              1.155 + h * v,
              0.128 + j * 0.024,
              j ? 0x89c94a : 0x4bb5a5,
              0.85 + 0.74 * v,
            ];
          },
          [0, 0, 1],
        );
      for (let i = 0; i < 13; i++) {
        const h = 0.125 + 0.196 * random();
        orb(
          pick([0x36a974, 0x7fc64c, 0xc5e958]),
          (i - 6) * 0.128,
          1.43 + h * 0.27,
          0.175,
          0.118,
          h,
          0.029,
          6,
        );
      }
      wood(cream, 0, 1.946, 0.203, 0.069, 1.616, 0.073);
      wood(cream, 0, 1.99, 0.21, 1.788, 0.074, 0.077);
      wood(honey, 0, 1.116, 0.26, 2.137, 0.119, 0.581);
      wood(wheat, 0, 1.18, 0.26, 2.097, 0.028, 0.565);
      curve(
        walnut,
        0.035,
        [
          [-1.037, 2.873, 0.313],
          [1.037, 2.873, 0.313],
        ],
        2,
      );
      for (const side of sides) {
        orb(gold, side * 1.045, 2.873, 0.313, 0.072);
        if (!pair) continue;
        // Pinch actual folds into the ties, spread out the two hems.
        surface(20, 15, (u, v) => {
          const t = side < 0 ? 1 - u : u,
            fold = cos(t * 6 * PI + v * 0.62);
          const w = 0.152 + 0.512 * max(0, (v - 0.364) / 0.636) ** 1.4 + 0.199 * max(0, 1 - v / 0.364);
          return [
            side * (0.953 - (1 - t) * w),
            1.198 + v * 1.653 + 0.035 * fold * (1 - v),
            0.383 + 0.064 * fold + 0.079 * sin(2 * PI * v) ** 2,
            t < 0.08 || v < 0.08 ? cream : cloth,
            1.06 + 0.24 * fold,
          ];
        });
        const u = 0.862 * side;
        orb(wine, u, 1.804, 0.412, 0.153, 0.085, 0.112);
        orb(gold, u, 1.815, 0.434, 0.145, 0.051, 0.109);
        turn(
          u - 0.083 * side,
          1.558,
          0.499,
          [
            [0, 0.052],
            [0.142, 0.019, brass],
            [0.247, 0.021, gold],
          ],
          7,
        );
      }
      surface(48, 5, (u, v) => {
        const fold = cos(12 * tau * u),
          drop = (0.047 * fold + 0.063 * cos(tau * 4 * u)) * (1 - v);
        return [
          (u - 0.5) * 1.954,
          2.594 + 0.303 * v + drop,
          0.459 + 0.055 * fold + 0.041 * sin(v * PI),
          v < 0.22 ? cream : cloth,
          1.03 + 0.226 * fold,
        ];
      });
      // Built-in chests occupy the blocked foot of the wall. The window
      // glass and flowers stay well above the player's interaction line.
      const offset = pair ? (x < 4 ? -0.325 : 0.325) : -0.078;
      const w = pair ? 2.061 : 1.954;
      wood(walnut, offset, 0.279, 0.484, w, 0.558, 0.837);
      wood(trim, offset, 0.33, 0.512, w - 0.054, 0.355, 0.832);
      for (const s of sides) {
        panel(jade, offset + s * w * 0.24, 0.331, 0.939, w * 0.45, 0.271, 0.048);
        orb(brass, offset + s * w * 0.24, 0.355, 0.981, 0.049, 0.048, 0.036);
      }
      wood(oak, offset, 0.561, 0.522, w + 0.02, 0.111, 0.857);
      wood(pair ? 0xed8758 : 0x64bfb1, offset, 0.669, 0.522, w - 0.108, 0.128, 0.734, 0.129);
      if (linen) {
        // A piped, buttoned squab leans into the sill opposite the pot.
        const side = -Math.sign(offset);
        wood(wheat, offset, 0.666, 0.522, w - 0.094, 0.021, 0.743, 0.129);
        at(
          offset + side * (w * 0.5 - 0.49),
          0.917,
          0.534,
          () => {
            const round = (a) => Math.sign(a) * abs(a) ** 0.56;
            surface(
              20,
              10,
              (u, v, i, j) => {
                const a = tau * u,
                  b = (v - 0.5) * PI * 0.976;
                const x = round(sin(a) * cos(b)),
                  z = round(cos(a) * cos(b));
                const dent = exp(-11 * (x * x + z * z));
                return [
                  0.376 * x,
                  0.125 * round(sin(b)) * (1 - 0.52 * dent),
                  0.244 * z,
                  j === 5 ? cream : pair ? 0xffb745 : 0xff7550,
                  1 - 0.32 * dent + 0.055 * cos(6 * a) * cos(b),
                ];
              },
              null,
              true,
            );
            orb(wine, 0, 0.068, 0, 0.042, 0.019, 0.042);
          },
          side * 0.16,
          0.48,
          side * 0.047,
        );
      }
      plant(offset + Math.sign(offset) * (w * 0.5 - 0.426), 0.736, 0.513, pair ? jade : coral);
    });
    finish("Open view of the garden · window chest");
  }

  function hearth() {
    at(fire, 0, 0.348, () => {
      wood(plum, 0, 0.077, 0.494, 1.585, 0.152, 0.986, 0.113);
      wood(0xbd7651, 0, 0.159, 0.512, 1.532, 0.09, 0.94, 0.087);
      panel(ink, 0, 0.61, 0.195, 1.23, 1.034, 0.284, 0.23);
      for (const s of sides) {
        for (let j = 0; j < 3; j++)
          wood(j % 2 ? 0xac5030 : 0xc16439, s * 0.582, 0.32 + j * 0.213, 0.492, 0.251, 0.211, 0.569);
        wood(wheat, s * 0.578, 0.844, 0.498, 0.293, 0.076, 0.58);
      }
      // Individual wedge stones, recessed firebox and a projecting key.
      for (let i = 0; i < 9; i++) {
        const a = (PI * (i + 0.5)) / 9,
          key = i === 4;
        at(
          0.581 * cos(a),
          0.829 + 0.486 * sin(a),
          0.523,
          () => {
            const wedge = [
              [-0.078, -0.118],
              [0.078, -0.118],
              [0.117, 0.12],
              [-0.117, 0.12],
            ];
            const c = key ? gold : i % 2 ? 0xe17b47 : oak;
            for (let j = 0; j < 4; j++) {
              const [x, y] = wedge[j],
                [u, v] = wedge[(j + 1) % 4];
              const k = vertex(x, y, -0.232, v - y, x - u, 0, c, 0.64);
              vertex(u, v, -0.232, v - y, x - u, 0, c, 0.64);
              vertex(u, v, 0.24, v - y, x - u, 0, c);
              vertex(x, y, 0.24, v - y, x - u, 0, c);
              quad(k, k + 1, k + 2, k + 3);
            }
            paint(c, wedge, 0.24);
          },
          0,
          0,
          a - PI / 2,
        );
      }
      wood(stove, 0, 1.455, 0.405, 1.452, 0.186, 0.694);
      wood(walnut, 0, 1.58, 0.459, 1.576, 0.139, 0.855);
      wood(honey, 0, 1.658, 0.458, 1.601, 0.065, 0.889);
      for (let j = -3; j <= 3; j++) {
        const x = j * 0.11,
          h = 0.438 + 0.303 * cos(j * 0.83) + random() * 0.13;
        const c = j % 2 ? 0xff9020 : 0xff4815;
        at(x, 0.277, 0.593, () => {
          surface(8, 6, (u, v) => {
            const r = 0.008 + 0.118 * (1 - v) ** 0.77 * (0.68 + 0.63 * sin(v * PI * 1.25));
            return [
              0.061 * sin(6 * v + j) + r * sin(tau * u),
              v * h,
              r * cos(tau * u),
              v < 0.39 ? 0xffdf43 : c,
              1.82 - 0.5 * v,
            ];
          });
        });
        orb(tint(0xffcf34, 1.84), x, 0.444, 0.701, 0.071, 0.107 + random() * 0.146, 0.061, 6);
      }
      for (const side of sides) {
        at(
          0,
          0.326,
          0.766 + side * 0.044,
          () => {
            curve(
              walnut,
              0.083,
              [
                [-0.394, 0, 0],
                [0.394, 0, 0],
              ],
              2,
            );
            curve(
              0xff7124,
              0.017,
              [
                [-0.292, 0.026, 0.074],
                [0.23, 0.039, 0.07],
              ],
              3,
            );
          },
          0,
          0,
          side * 0.203,
        );
        orb(ink, 0.381 * side, 0.278, 0.807, 0.067, 0.099, 0.064);
      }
    });
    finish("Brick arch · banked embers and split logs");
  }

  function chair(x, z, yaw, floor) {
    at(
      x,
      linen ? floor : 0.018,
      z,
      () => {
        for (const s of sides) {
          const a = 0.239 * s;
          turn(
            a,
            0,
            -0.152,
            [
              [0, 0.039],
              [0.071, 0.044, oak],
              [0.296, 0.029, cherry],
              [0.41, 0.05, walnut],
            ],
            7,
          );
          curve(cherry, 0.038, [
            [a, 0, 0.173],
            [a, 0.431, 0.146],
            [a, 0.68, 0.16],
            [a, 0.929, 0.19],
          ]);
          orb(gold, a, 0.93, 0.19, 0.051, 0.061, 0.049, 6);
        }
        wood(walnut, 0, 0.405, 0, 0.612, 0.077, 0.443, 0.068);
        wood(coral, 0, 0.48, 0, 0.603, 0.119, 0.435, 0.103);
        wood(wheat, 0, 0.493, 0, 0.611, 0.022, 0.44, 0.11);
        for (const s of sides) {
          surface(10, 3, (u, v) => {
            const t = (2 * u - 1) * s,
              arch = 1 - t * t;
            return [
              0.25 * t,
              0.633 + 0.065 * arch + v * (0.263 + 0.04 * arch),
              0.144 + 0.047 * (arch + v) + s * 0.028,
              v === 0 ? walnut : 0xe45b31,
              0.77 + 0.23 * v,
            ];
          });
          orb(wheat, 0, 0.838, 0.21 + 0.026 * s, 0.084, 0.081, 0.029, 6);
        }
        curve(
          honey,
          0.032,
          [
            [-0.25, 0.906, 0.191],
            [0, 1.006, 0.242],
            [0.25, 0.906, 0.191],
          ],
          8,
        );
      },
      yaw,
    );
  }
  function table(x, z, striped) {
    // Chairs have floor behaviour. Push them under the apron on the side
    // of their actual tile rather than placing a seat through the actor.
    const dx = striped ? 0.064 : -0.123,
      dz = striped ? 0.101 : 0;
    const floor = striped ? 0 : 0.008;
    if (striped) {
      chair(x + 0.435, z - 0.69, PI, floor);
      chair(x - 0.686, z + 0.426, -PI / 2, floor);
    } else {
      for (const s of sides) chair(x + 0.686, z + 0.45 * s, PI / 2, floor);
    }
    const w = striped ? 1.53 : 1.484,
      d = striped ? 1.506 : 1.802;
    at(x + dx, 0, z + dz, () => {
      for (const s of sides)
        for (const t of sides) {
          const a = s * 0.475,
            b = t * (d / 2 - 0.178);
          turn(
            a,
            linen ? floor : 0.006,
            b,
            [
              [0, 0.072],
              [0.066, 0.086, walnut],
              [0.105, 0.072, oak],
              [0.255, 0.041, cherry],
              [0.404, 0.085, oak],
              [0.451, 0.092, honey],
              [0.511, 0.061, cherry],
              [0.635, 0.075, oak],
              [0.715, 0.095, cherry],
            ],
            9,
          );
        }
      wood(walnut, 0, 0.687, 0, w - 0.208, 0.157, d - 0.201);
      wood(oak, 0, 0.765, 0, w, 0.125, d, 0.124);
      wood(honey, 0, 0.817, 0, w + 0.009, 0.076, d + 0.01, 0.124);
      wood(striped ? 0xf6b939 : wheat, 0, 0.853, 0, w - 0.043, linen ? 0.054 : 0.04, d - 0.041, 0.107);
      if (linen) {
        // Sample contact under the dishes and book on the actual cloth.
        // Join the two edges to the hanging folds without piercing the apron.
        surface(
          24,
          20,
          (u, v, i, j) => {
            const edge = min(i, 24 - i);
            const band = abs(i - 12);
            const c =
              edge <= 1
                ? cream
                : striped
                  ? band === 5 || band === 9
                    ? coral
                    : band < 5
                      ? 0xffc965
                      : wheat
                  : edge === 2
                    ? mint
                    : linen;
            return [(u - 0.5) * (w - 0.24), 0.886, (0.5 - v) * (d + 0.024), c, 1 + 0.046 * cos(10 * PI * u)];
          },
          [0, 1, 0],
        );
      } else
        top(0, 0.876, 0, () => {
          rect(cream, 0, 0, 0, w - 0.147, d - 0.146, 0.085);
          rect(striped ? 0xffc84f : 0xffce65, 0, 0, 0.004, w - 0.198, d - 0.196, 0.062);
          if (striped)
            for (const i of [-2, -1, 0, 1, 2]) {
              rect(i % 2 ? 0xf49231 : cream, 0.269 * i, 0, 0.008, 0.175, d - 0.165);
            }
        });
      for (const s of sides) {
        // A scalloped linen drop and a contrasting stitched hem.
        surface(linen ? 24 : 32, 5, (u, v) => {
          const fold = cos(u * tau * 5);
          if (linen) {
            const hem = 0.59 - 0.036 * fold;
            return [
              s * (u - 0.5) * (w - 0.24),
              hem + (0.886 - hem) * v,
              s * (d / 2 + 0.012 + (0.031 + 0.029 * fold) * (1 - v)),
              v <= 0.2 || u < 0.07 || u > 0.93 ? cream : striped ? 0xffb244 : linen,
              0.94 + fold * 0.16,
            ];
          }
          const c = striped ? [cream, wheat, 0xffa735, wheat, cream][min(4, Math.floor(u * 5))] : wheat;
          return [
            s * (u - 0.5) * (w - 0.24),
            0.603 + v * 0.264 - 0.037 * fold * (1 - v),
            s * (d / 2 + 0.009 + 0.024 * fold * (1 - v)),
            v < 0.21 ? cream : c,
            0.94 + fold * 0.122,
          ];
        });
      }
    });
    return [x + dx, 0.887, z + dz];
  }
  function drawers(x, y, z, w, h, count, c) {
    wood(walnut, x, y + h * 0.5, z, w - 0.043, h, 0.689);
    for (let j = 0; j < count; j++) {
      const stride = (h - 0.13) / count,
        v = y + 0.074 + stride * (j + 0.5);
      panel(c, x, v, z + 0.362, w - 0.144, stride - 0.029, 0.098, 0.052);
      panel(tint(c, 1.23), x, v, z + 0.411, w - 0.226, stride - 0.117, 0.032);
      const handles = w > 1.04 ? sides : [0];
      for (const s of handles) {
        const a = x + w * 0.273 * s;
        orb(walnut, a, v, z + 0.427, 0.069, 0.061, 0.026);
        orb(gold, a, v + 0.012, z + 0.454, 0.047, 0.042, 0.046);
      }
    }
    wood(oak, x, y + 0.068, z, w, 0.126, 0.758);
    wood(honey, x, y + h + 0.011, z, w + 0.008, 0.108, 0.788);
  }
  function vine(x, y, z, s) {
    const stem = [];
    for (let i = 0; i <= 9; i++) {
      const t = i / 9;
      stem.push([x + s * 1.31 * t, y + 0.041 * sin(t * tau) - 1.03 * (1 - t) ** 5, z + 0.078 * cos(t * 9)]);
    }
    curve(jade, 0.022, stem, 14);
    for (let i = 0; i < 10; i++) {
      const [u, v, f] = stem[i];
      for (const t of sides) {
        const c = pick([grass, 0x378939, 0x5dae33, 0xaccd41]);
        at(
          u + t * 0.056,
          v - 0.02,
          f,
          () => orb(c, 0, 0, 0, 0.093, 0.186, 0.062, 6),
          0.19 * t,
          0.49 * sin(i),
          t * (0.75 + 0.44 * sin(i)),
        );
      }
      if (i % 4 === 1) bloom(u, v - 0.104, f + 0.08, 0.106, coral);
    }
  }
  boards();
  walls();
  threshold();
  for (const x of windows) window(x);
  hearth();
  for (const s of sides) vine(mid - 5.028 * s, 3.237, 0.75, s);
  finish("Trailing nasturtiums");
  const shade = () => shadeRoom(T, root);
  return {
    at,
    top,
    finish,
    shade,
    wood,
    panel,
    surface,
    turn,
    disk,
    orb,
    curve,
    paint,
    rect,
    circle,
    stroke,
    tint,
    pick,
    daylight,
    spray,
    bloom,
    plant,
    table,
    drawers,
  };
}

export default function travellers(brush) {
  const { map, random } = brush;
  const {
    at,
    top,
    finish,
    shade,
    wood,
    panel,
    surface,
    turn,
    disk,
    orb,
    curve,
    paint,
    rect,
    circle,
    stroke,
    tint,
    pick,
    daylight,
    spray,
    bloom,
    table,
    drawers,
  } = cottage(brush, {
    linen: 0x297f88,
    trim: 0x308679,
    fire: 6.6,
    wall: 0xffdfa0,
    stove: 0x399280,
    pine: [0xe6a052, 0xf0ad56, 0xe8a958, 0xf3b863, 0xe6a45a],
  });

  function compass(r, c, accent) {
    circle(c, 0, 0, 0, r, r * 0.956, 48);
    circle(c, 0, 0, 0.002, r * 0.86, r * 0.842, 40);
    for (let j = 0; j < 8; j++) {
      const len = r * (j % 2 ? 0.482 : 0.787);
      at(
        0,
        0,
        0.004,
        () => {
          paint(c, [
            [-0.133 * r, 0.113 * r],
            [0, len],
            [0, 0.03 * r],
          ]);
          paint(accent, [
            [0, len],
            [0.133 * r, 0.113 * r],
            [0, 0.03 * r],
          ]);
        },
        0,
        0,
        (j * PI) / 4,
      );
    }
    circle(accent, 0, 0, 0.007, 0.179 * r);
    circle(c, 0, 0, 0.009, 0.102 * r);
  }
  function travelRug() {
    // 235…247, seven by four. Use the same light as the boards so that
    // each bar of the window continues right across the deep wool pile.
    const w = 3.376,
      d = 1.886,
      r = 0.413;
    surface(
      60,
      36,
      (u, v) => {
        const a = (u - 0.5) * 2,
          b = (1 - 2 * v) * d;
        const t = max(0, abs(b) - d + r),
          x = 4 + a * (w - r + Math.sqrt(max(0, r * r - t * t))),
          z = 4.5 + b;
        const l = 0.941 + 0.022 * cos(60 * x) + 0.027 * sin(87 * z);
        return [x, 0.009, z, 0xffad69, daylight(x, z) * l];
      },
      [0, 1, 0],
    );
    const threads = [0, 0.05, 0.085, 0.129, 0.191, 0.207, 0.244, 0.272];
    const dyes = [wine, 0xcf552f, wheat, cream, 0xff8952, 0xff9751, cream, 0xffba71];
    for (const s of sides) {
      surface(
        56,
        7,
        (u, v, i, j) => {
          const x = 4 + s * (2 * u - 1) * (w - r),
            z = 4.5 + s * (d - threads[j]);
          return [x, 0.013, z, dyes[j], daylight(x, z)];
        },
        [0, 1, 0],
      );
      surface(
        28,
        7,
        (u, v, i, j) => {
          const x = 4 + s * (w - threads[j]),
            z = 4.5 - s * (2 * u - 1) * (d - r);
          return [x, 0.013, z, dyes[j], daylight(x, z)];
        },
        [0, 1, 0],
      );
      for (const q of sides)
        surface(
          9,
          7,
          (u, v, i, j) => {
            const a = ((s * q > 0 ? 1 - u : u) * PI) / 2;
            const x = 4 + s * (w - r + (r - threads[j]) * cos(a)),
              z = 4.5 + q * (d - r + (r - threads[j]) * sin(a));
            return [x, 0.013, z, dyes[j], daylight(x, z)];
          },
          [0, 1, 0],
        );
      for (let i = -12; i <= 12; i++) {
        const x = 4 + i * 0.23,
          z = 4.5 + s * 1.516;
        top(x, 0.014, z, () =>
          paint(tint(i % 2 ? 0xffc379 : 0xf58c54, daylight(x, z)), [
            [-0.081, 0],
            [0, 0.062],
            [0.081, 0],
            [0, -0.062],
          ]),
        );
      }
      for (let i = -16; i <= 16; i++) {
        const x = 4 + s * (w + 0.058),
          z = 4.5 + i * 0.089;
        top(
          x,
          0.008,
          z,
          () => rect(tint(i % 2 ? cream : wheat, daylight(x, z)), 0, 0, 0, 0.116 + 0.058 * random(), 0.04),
          0.119 * sin(i),
        );
      }
    }
    top(5.769, 0.014, 4.51, () => compass(0.967, 0xffd289, 0xe88752), 0.296);
    finish("Persimmon wool · compass rose and hand-bound selvedges");
  }
  function trees() {
    for (let z = 2; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        if (![0x298, 0x22a].includes(map.tile(x, z))) continue;
        const front = z === map.height - 1;
        // Keep the canopy compact, especially beside the southern approach.
        const h = front ? 0.731 : 0.834 + 0.102 * random();
        turn(
          x,
          0,
          z,
          [
            [0.003, 0.209],
            [0.061, 0.23, fir],
            [0.084, 0.242, honey],
            [0.438, 0.313, 0x75b6ae],
            [0.491, 0.326, cream],
            [0.578, 0.331, fir],
            [0.591, 0.276, gold],
            [0.55, 0.266, plum],
          ],
          12,
        );
        curve(
          oak,
          0.068,
          [
            [x, 0.538, z],
            [x + 0.021, (h + 0.538) / 2, z],
            [x, h, z],
          ],
          6,
        );
        for (let j = 0; j < 3; j++) {
          const a = (j * tau) / 3;
          const u = x + 0.193 * cos(a),
            v = z + 0.193 * sin(a);
          curve(
            cherry,
            0.033,
            [
              [x, h - 0.224, z],
              [u, h - 0.045, v],
            ],
            2,
          );
          orb(pick([0x287743, 0x49963e, 0x68ac32]), u, h + 0.081, v, 0.243, 0.256, 0.24);
          spray(u, h + 0.146, v, 0.536, 9);
        }
        orb(0x6abf40, x, h + 0.264, z, 0.359, 0.266, 0.358);
        spray(x, h + 0.295, z, 0.841);
        for (let j = 0; j < 4; j++) {
          const a = j * 2.4;
          bloom(
            x + 0.31 * cos(a),
            h + 0.288 + 0.088 * sin(4 * a),
            z + 0.32 * sin(a),
            0.084,
            j % 2 ? white : coral,
          );
        }
      }
    finish("Three clipped citrus trees in celadon pots");
  }

  function hutch() {
    // West pair: a glazed cupboard followed by a chest of chart drawers.
    drawers(0.5, 0, 0.774, 1.893, 0.706, 1, cherry);
    wood(fir, 0.5, 1.376, 0.738, 1.863, 1.263, 0.612);
    for (const y of [0.883, 1.374]) {
      wood(honey, 0.5, y, 0.84, 1.706, 0.062, 0.627);
      for (let i = 0; i < 6; i++) {
        const a = -0.181 + i * 0.272;
        turn(
          a,
          y + 0.028,
          1.054,
          [
            [0, 0.069],
            [0.052, 0.103, jade],
            [0.177, 0.118, white],
            [0.221, 0.092, 0x73b3c6],
            [0.241, 0.076, gold],
          ],
          8,
        );
      }
    }
    for (const s of sides) {
      const x = 0.5 + 0.426 * s;
      for (const t of sides) {
        wood(oak, x + 0.396 * t, 1.36, 1.2, 0.071, 1.106, 0.1);
        wood(oak, x, 1.36 + 0.528 * t, 1.199, 0.836, 0.075, 0.099);
      }
      // Reflections are narrow enough to see the ceramics behind the glass.
      for (const a of [-0.25, 0.13])
        paint(
          [0x9be1e3, white, 0xa1e6ec, white],
          [
            [x - 0.326, 1.225 + a],
            [x - 0.291, 1.209 + a],
            [x + 0.26, 1.59 + a],
            [x + 0.218, 1.61 + a],
          ],
          1.211,
        );
      orb(gold, 0.5 + s * 0.076, 1.209, 1.267, 0.051);
    }
    wood(cherry, 0.5, 1.964, 0.826, 1.931, 0.122, 0.868);
    wood(wheat, 0.5, 2.057, 0.817, 1.962, 0.106, 0.922);
    // A straw sun hat, the folded oilskin and two rolled charts.
    at(0.149, 2.115, 0.804, () => {
      turn(
        0,
        0,
        0,
        [
          [0, 0.262],
          [0.043, 0.434, brass],
          [0.063, 0.446, wheat],
          [0.089, 0.267, honey],
          [0.152, 0.251, red],
          [0.268, 0.237, wheat],
          [0.314, 0.19, 0xffd27c],
        ],
        20,
      );
      at(
        0.219,
        0.127,
        0.153,
        () => {
          for (const s of sides) orb(red, s * 0.054, 0.006, 0, 0.058, 0.042, 0.031);
          orb(wine, 0, 0.007, 0.015, 0.034);
        },
        0.93,
      );
    });
    at(
      0.926,
      2.113,
      0.806,
      () => {
        wood(jade, 0, 0.051, 0, 0.621, 0.098, 0.539, 0.085);
        wood(0x4ba68e, 0, 0.137, 0, 0.601, 0.091, 0.528, 0.083);
        for (const s of sides)
          at(
            0.107 * s,
            0.279,
            0,
            () => {
              disk(cream, 0, 0, 0, 0.091, 0.623, 10);
              disk(wine, 0, 0, 0, 0.093, 0.073, 10);
              disk(oak, 0, 0.312, 0, 0.059, 0.012, 10);
              disk(wheat, 0, 0.321, 0, 0.037, 0.009, 10);
            },
            0.133 * s,
            PI / 2,
          );
      },
      -0.087,
    );
    drawers(2.48, 0, 0.766, 1.826, 1.721, 4, 0xcd7937);
    for (let i = 0; i < 4; i++) {
      panel(brass, 2.48, 0.265 + i * 0.397, 1.201, 0.367, 0.137, 0.039);
      rect(cream, 2.48, 0.266 + i * 0.397, 1.228, 0.289, 0.081);
      rect(walnut, 2.48, 0.266 + i * 0.397, 1.232, 0.153, 0.019);
    }
    // The keepsake ship sits in a little cradle on the chest.
    at(
      2.446,
      1.794,
      0.813,
      () => {
        wood(fir, 0, 0.051, 0, 1.077, 0.105, 0.396);
        surface(18, 4, (u, v) => {
          const t = u * tau;
          return [
            (0.368 + 0.286 * v) * sin(t),
            0.108 + 0.208 * v + 0.091 * sin(t) ** 2,
            0.127 * cos(t) * (0.62 + 0.5 * v),
            v === 1 ? cream : v === 0.75 ? coral : 0x236482,
          ];
        });
        wood(oak, 0, 0.316, 0, 0.984, 0.052, 0.254, 0.121);
        wood(walnut, -0.015, 0.749, 0, 0.042, 0.978, 0.041);
        for (const s of sides)
          surface(7, 8, (u, v) => {
            const t = s < 0 ? 1 - u : u,
              w = 0.029 + 0.51 * (1 - v);
            return [
              s * (0.046 + t * w),
              0.431 + v * (s < 0 ? 0.578 : 0.706) + 0.039 * t,
              0.053 + 0.126 * sin(t * PI) * (1 - v),
              v === 0.25 || v === 0.375 ? coral : cream,
              1.14 - 0.29 * t,
            ];
          });
        paint(
          red,
          [
            [0, 1.234],
            [0.351, 1.184],
            [0.263, 1.109],
            [0.342, 1.052],
            [0, 1.064],
          ],
          0.021,
        );
        for (let i = -2; i <= 2; i++) circle(gold, i * 0.166, 0.244, 0.149, 0.032);
      },
      -0.28,
    );
    finish("Glass-front china cupboard and chart drawers");
  }
  function landscape() {
    at(
      6.575,
      2.325,
      0.473,
      () => {
        panel(walnut, 0, 0, 0, 1.499, 1.152, 0.21, 0.102);
        rect(gold, 0, 0, 0.113, 1.397, 1.033, 0.055);
        rect(cream, 0, 0, 0.118, 1.339, 0.98, 0.041);
        rect(0x86d8e4, 0, 0, 0.124, 1.224, 0.86);
        circle(0xffed84, -0.315, 0.179, 0.128, 0.162);
        paint(
          blue,
          [
            [-0.61, -0.21],
            [-0.61, 0.021],
            [-0.291, 0.178],
            [-0.169, 0.035],
            [0.149, 0.336],
            [0.461, 0.093],
            [0.612, 0.153],
            [0.612, -0.215],
          ],
          0.133,
        );
        paint(
          white,
          [
            [-0.02, 0.169],
            [0.149, 0.335],
            [0.33, 0.193],
            [0.203, 0.23],
            [0.138, 0.174],
            [0.074, 0.217],
          ],
          0.137,
        );
        paint(
          jade,
          [
            [-0.61, -0.331],
            [-0.61, 0.061],
            [-0.306, -0.019],
            [0.089, -0.16],
            [0.455, 0.093],
            [0.61, -0.091],
            [0.61, -0.331],
          ],
          0.141,
        );
        rect(0x328bb1, 0, -0.308, 0.144, 1.222, 0.239);
        for (let i = 0; i < 6; i++)
          rect(mint, -0.457 + 0.174 * i, -0.278 + 0.058 * sin(5 * i), 0.15, 0.138, 0.02);
      },
      0,
      -0.184,
    );
    // Signal flags run flat against the wall above the pair of pots.
    const line = (x) => 2.754 - 0.399 * (1 - x * x);
    curve(
      walnut,
      0.017,
      [-1, -0.5, 0, 0.5, 1].map((u) => [8.479 + 0.968 * u, line(u), 0.348]),
    );
    for (let j = -2; j <= 2; j++) {
      const u = j * 0.352;
      at(
        8.479 + 0.968 * u,
        line(u),
        0.369,
        () => {
          const c = [jade, coral, blue, gold, wine][j + 2];
          paint(c, [
            [-0.143, 0.006],
            [0.143, 0.006],
            [0.107, -0.355],
            [0, -0.446],
            [-0.107, -0.355],
          ]);
          if (j === 0) circle(cream, 0, -0.174, 0.008, 0.083);
          else if (j % 2) rect(cream, 0, -0.181, 0.008, 0.238, 0.064);
          else
            paint(
              cream,
              [
                [0, -0.055],
                [0.078, -0.172],
                [0, -0.293],
                [-0.078, -0.172],
              ],
              0.008,
            );
        },
        0,
        0,
        0.54 * u,
      );
    }
    // A copper kettle set back on the mantel.
    at(
      6.967,
      1.693,
      0.922,
      () => {
        turn(0, 0, 0, [
          [0, 0.097],
          [0.071, 0.17, walnut],
          [0.165, 0.162, oak],
          [0.23, 0.101, brass],
          [0.246, 0.122, plum],
          [0.282, 0.041, honey],
        ]);
        curve(ink, 0.019, [
          [-0.143, 0.177, 0],
          [-0.147, 0.383, 0],
          [0, 0.464, 0],
          [0.151, 0.386, 0],
          [0.147, 0.177, 0],
        ]);
        curve(brass, 0.037, [
          [-0.097, 0.072, 0],
          [-0.209, 0.121, 0],
          [-0.279, 0.258, 0],
        ]);
        orb(walnut, 0, 0.289, 0, 0.043);
      },
      0.244,
    );
    finish("Above the fire · the far shore");
  }
  function tea() {
    const [x, y, z] = table(2.5, 4.5, false);
    at(x, y, z, () => {
      // A partly unfolded route with islands and a dotted crossing.
      at(
        -0.251,
        0,
        -0.135,
        () => {
          wood(0xc38c4a, 0, 0.011, 0, 0.776, 0.023, 0.951);
          top(0, 0.026, 0, () => {
            rect(cream, 0, 0, 0, 0.764, 0.934, 0.022);
            rect(0x7dcbbd, 0, 0, 0.005, 0.754, 0.909);
            paint(
              0xd5df70,
              [
                [-0.372, 0.449],
                [0.31, 0.449],
                [0.187, 0.266],
                [-0.087, 0.131],
                [-0.114, 0.006],
                [-0.372, -0.146],
              ],
              0.01,
            );
            paint(
              0xaaca4a,
              [
                [0.372, -0.45],
                [0.372, 0.082],
                [0.181, -0.084],
                [0.052, -0.13],
                [-0.151, -0.449],
              ],
              0.01,
            );
            // Breakers and a pair of peaks echo the painting over the hearth.
            paint(
              jade,
              [
                [-0.245, 0.3],
                [-0.131, 0.42],
                [-0.055, 0.343],
                [0.005, 0.391],
                [0.101, 0.3],
              ],
              0.014,
            );
            paint(
              white,
              [
                [-0.185, 0.355],
                [-0.131, 0.42],
                [-0.077, 0.363],
                [-0.124, 0.382],
              ],
              0.018,
            );
            paint(
              0x468e65,
              [
                [0.103, -0.373],
                [0.211, -0.196],
                [0.335, -0.161],
                [0.335, -0.373],
              ],
              0.014,
            );
            for (const [x, y] of [
              [-0.245, -0.19],
              [0.216, 0.154],
            ]) {
              stroke(white, 0.016, 0.012, [
                [x - 0.067, y],
                [x, y + 0.023],
                [x + 0.067, y],
              ]);
            }
            for (let i = 0; i < 8; i++)
              circle(wine, -0.256 + 0.064 * i, 0.206 - 0.056 * i + 0.049 * sin(i), 0.017, 0.018);
            stroke(red, 0.02, 0.028, [
              [-0.32, 0.16],
              [-0.208, 0.256],
            ]);
            stroke(red, 0.02, 0.028, [
              [-0.32, 0.256],
              [-0.208, 0.16],
            ]);
          });
        },
        0.084,
      );
      at(-0.212, -0.004, 0.593, () => {
        disk(walnut, 0, 0.03, 0, 0.172, 0.052, 20);
        disk(brass, 0, 0.065, 0, 0.165, 0.04, 20);
        top(
          0,
          0.091,
          0,
          () => {
            circle(fir, 0, 0, 0, 0.138);
            compass(0.126, white, coral);
          },
          0.71,
        );
      });
      turn(
        0.401,
        0,
        0.24,
        [
          [0, 0.123],
          [0.024, 0.215, jade],
          [0.052, 0.235, white],
          [0.057, 0.168, blue],
          [0.039, 0.131, cream],
        ],
        18,
      );
      turn(
        0.401,
        0.039,
        0.24,
        [
          [0, 0.086],
          [0.057, 0.117, jade],
          [0.155, 0.143, white],
          [0.186, 0.137, white],
          [0.188, 0.117, wheat],
          [0.146, 0.113, cream],
          [0.144, 0.111, 0x8d411b],
        ],
        18,
      );
      curve(white, 0.021, [
        [0.519, 0.19, 0.24],
        [0.626, 0.183, 0.24],
        [0.618, 0.104, 0.24],
        [0.51, 0.09, 0.24],
      ]);
      // Round field flask with a leather loop and a stopper.
      turn(0.394, 0, -0.562, [
        [0, 0.114],
        [0.056, 0.135, fir],
        [0.21, 0.129, jade],
        [0.274, 0.077, mint],
        [0.312, 0.066, fir],
        [0.37, 0.078, honey],
      ]);
      curve(walnut, 0.016, [
        [0.31, 0.249, -0.562],
        [0.192, 0.28, -0.561],
        [0.286, 0.041, -0.56],
      ]);
    });
    finish("Two places · sea chart, compass, flask and tea");
  }
  travelRug();
  trees();
  hutch();
  landscape();
  tea();
  shade();
}
