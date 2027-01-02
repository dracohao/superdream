// The third procession bridge, between Glacia's chamber and Drake's door.
// Glacia's cold follows the walker: rime, crystal and frozen falls crowd the
// south end and thin out towards the dragon crest over the north arch.
export const name = "Ever Grande City Hall 3";
export const indoor = true;
export const actors = {};

export default function procession({ T, root, map, random }) {
  const { PI, sin, cos, abs, min, max, hypot, exp, floor, round } = Math;
  const tau = 2 * PI,
    half = PI / 2,
    sides = [-1, 1];
  const sat = (t) => min(1, max(0, t));
  const smooth = T.MathUtils.smoothstep,
    lerp = T.MathUtils.lerp;
  const range = (a, b) => a + (b - a) * random();
  const lit = (c, k) => new T.Color(c).multiplyScalar(k);
  const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), sat(t));

  const ink = 0x1b2145,
    night = 0x232d63,
    indigo = 0x2f3f86,
    sapphire = 0x2c61ab;
  const azure = 0x3f93d0,
    cyan = 0x58d3ec,
    ice = 0xa9ecfb,
    rime = 0xe6fbff;
  const ivory = 0xfff3dc,
    pearl = 0xe2dde4,
    jade = 0x8cc9bf,
    lilac = 0xa79bd6;
  const coral = 0xf4552f,
    ember = 0xb92f35,
    apricot = 0xff9a58;
  const bronze = 0x92502a,
    brass = 0xe79a35,
    gold = 0xffc04a,
    gilt = 0xffe08a;
  const glow = lit(0xc2faff, 1.75),
    lamp = lit(0xfff0b4, 1.9);
  const flat = 0,
    bright = 5,
    gloss = 12;

  // The walk spans columns 4 to 6. All ornament belongs to the solid
  // rail tiles, the drop on either side or the wall behind the doorway.
  const door = map.warps.find((w) => w.z < 6),
    exits = map.warps.filter((w) => w.z > 6);
  const mid = door.x,
    end = exits[0].z + 0.5;
  const bays = [6.95, 9.55, 12.15];
  const lake = -2.5,
    wall = door.z + 0.26,
    ledge = 5.5;

  // ---- Workshop. Every primitive is a loose triangle list. Closed pieces
  // are turned outwards by volume, open sheets by a hint. Shared normals
  // stop at a crease, so bevels stay crisp and turned work stays round.
  const material = new T.MeshLambertMaterial({ vertexColors: true });
  const frame = new T.Matrix4(),
    v = new T.Vector3();
  let bin = null;
  function at(x, y, z, draw, { yaw = 0, pitch = 0, roll = 0, scale = 1 } = {}) {
    const keep = frame.clone();
    frame.multiply(
      new T.Matrix4().compose(
        new T.Vector3(x, y, z),
        new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, "YXZ")),
        new T.Vector3(scale, scale, scale),
      ),
    );
    draw();
    frame.copy(keep);
  }
  function emit(points, colors, { crease = 38, hint } = {}) {
    const n = points.length / 9,
      face = new Float64Array(n * 3);
    let volume = 0;
    const h = hint && new T.Vector3(...hint).transformDirection(frame);
    const w = new Float64Array(points.length);
    for (let i = 0; i < points.length; i += 3) v.fromArray(points, i).applyMatrix4(frame).toArray(w, i);
    const cx = w[0],
      cy = w[1],
      cz = w[2];
    for (let i = 0; i < n; i++) {
      const j = i * 9;
      const ax = w[j + 3] - w[j],
        ay = w[j + 4] - w[j + 1],
        az = w[j + 5] - w[j + 2];
      const bx = w[j + 6] - w[j],
        by = w[j + 7] - w[j + 1],
        bz = w[j + 8] - w[j + 2];
      const x = ay * bz - az * by,
        y = az * bx - ax * bz,
        z = ax * by - ay * bx;
      face.set([x, y, z], i * 3);
      volume += h ? x * h.x + y * h.y + z * h.z : x * (w[j] - cx) + y * (w[j + 1] - cy) + z * (w[j + 2] - cz);
    }
    const s = volume < 0 ? -1 : 1,
      limit = cos((crease * PI) / 180);
    const near = new Map(),
      key = (i) => round(w[i] * 4e3) + "," + round(w[i + 1] * 4e3) + "," + round(w[i + 2] * 4e3);
    const keys = [];
    for (let i = 0; i < points.length; i += 3) {
      const k = key(i);
      keys.push(k);
      if (!near.has(k)) near.set(k, []);
      near.get(k).push(floor(i / 9));
    }
    for (let i = 0; i < n; i++) {
      const fx = face[i * 3],
        fy = face[i * 3 + 1],
        fz = face[i * 3 + 2],
        fl = hypot(fx, fy, fz);
      if (fl < 1e-9) continue;
      const order = s > 0 ? [0, 1, 2] : [0, 2, 1];
      for (const o of order) {
        const a = i * 3 + o;
        let x = 0,
          y = 0,
          z = 0;
        for (const f of near.get(keys[a])) {
          const u = face[f * 3],
            p = face[f * 3 + 1],
            q = face[f * 3 + 2],
            l = hypot(u, p, q);
          if (l > 1e-9 && (u * fx + p * fy + q * fz) / (l * fl) >= limit) {
            x += u;
            y += p;
            z += q;
          }
        }
        const l = s / (hypot(x, y, z) || 1);
        const nx = x * l,
          ny = y * l,
          nz = z * l;
        const wx = w[a * 3],
          wy = w[a * 3 + 1],
          wz = w[a * 3 + 2];
        let c = colors[a];
        if (bin.wash) c = bin.wash(c, wx, wy, wz, nx, ny, nz);
        const id = [wx, wy, wz, nx, ny, nz, c.r, c.g, c.b].map((t) => round(t * 2e3)).join();
        let index = bin.seen.get(id);
        if (index === undefined) {
          index = bin.p.length / 3;
          bin.seen.set(id, index);
          bin.p.push(wx, wy, wz);
          bin.n.push(nx, ny, nz);
          bin.c.push(c.r, c.g, c.b);
        }
        bin.i.push(index);
      }
    }
  }
  function part(label, kind, draw, wash) {
    bin = { p: [], n: [], c: [], i: [], seen: new Map(), wash };
    draw();
    const g = new T.BufferGeometry();
    for (const [k, a] of [
      ["position", bin.p],
      ["normal", bin.n],
      ["color", bin.c],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(a, 3));
    g.setIndex(bin.i);
    const mesh = new T.Mesh(g, material);
    mesh.name = label;
    if (kind) mesh.userData.fieldMaterial = kind;
    root.add(mesh);
  }
  const dye = (c) =>
    typeof c === "function"
      ? c
      : (
          (k) => () =>
            k
        )(c.isColor ? c : new T.Color(c));
  function shape(geometry, c, options) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry,
      f = dye(c);
    const p = Array.from(g.attributes.position.array),
      colors = [];
    for (let i = 0; i < p.length; i += 3) colors.push(f(p[i], p[i + 1], p[i + 2]));
    emit(p, colors, options);
  }
  // sample(u, t) gives [x, y, z, color] over a sheet.
  function sheet(cols, rows, sample, options) {
    const grid = [],
      p = [],
      c = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) grid.push(sample(i / cols, j / rows, i, j));
    const put = (q) => {
      p.push(q[0], q[1], q[2]);
      c.push(q[3].isColor ? q[3] : new T.Color(q[3]));
    };
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        const a = grid[j * (cols + 1) + i],
          b = grid[j * (cols + 1) + i + 1];
        const d = grid[(j + 1) * (cols + 1) + i],
          e = grid[(j + 1) * (cols + 1) + i + 1];
        if ((i + j) % 2) for (const q of [a, b, e, a, e, d]) put(q);
        else for (const q of [a, b, d, b, e, d]) put(q);
      }
    emit(p, c, options);
  }
  // A cushion-cut block, bevelled on the upper rim and all four corners.
  function block(c, x, y, z, w, h, d, bevel = 0.03, foot = c) {
    const b = min(bevel, w * 0.3, d * 0.3, h * 0.45),
      r = b * 1.5;
    const ring = (yy, inset) => {
      const a = w / 2 - inset,
        e = d / 2 - inset,
        q = max(0.002, r - inset * 0.5);
      return [
        [a, e - q],
        [a - q, e],
        [q - a, e],
        [-a, e - q],
        [-a, q - e],
        [q - a, -e],
        [a - q, -e],
        [a, q - e],
      ].map(([u, t]) => [x + u, yy, z + t]);
    };
    const rows = [
      ring(y - h / 2, 0),
      ring(y + h / 2 - b, 0),
      ring(y + h / 2 - b * 0.3, b * 0.3),
      ring(y + h / 2, b),
    ];
    const p = [],
      col = [],
      f = dye(c),
      g = dye(foot);
    const put = (q, low) => {
      p.push(...q);
      col.push((low ? g : f)(...q));
    };
    for (let j = 1; j < rows.length; j++)
      for (let i = 0; i < 8; i++) {
        const k = (i + 1) % 8,
          a = rows[j - 1],
          e = rows[j],
          low = j === 1;
        put(a[i], low);
        put(e[i]);
        put(e[k]);
        put(a[i], low);
        put(e[k]);
        put(a[k], low);
      }
    for (let i = 1; i < 7; i++) {
      put(rows[3][0]);
      put(rows[3][i + 1]);
      put(rows[3][i]);
      put(rows[0][0], 1);
      put(rows[0][i], 1);
      put(rows[0][i + 1], 1);
    }
    emit(p, col, { crease: 32 });
  }
  // Profile rows are [height, radius, color]. Flutes cut into the shaft
  // only where a row asks for them with a fourth value.
  function turn(x, y, z, rows, n = 20, flutes = 0) {
    const m = flutes ? flutes * 4 : n,
      p = [],
      c = [];
    const cut = [0, 0.62, 1, 0.62];
    const at = (row, i) => {
      const a = (tau * i) / m,
        r = row[1] * (1 - (row[3] || 0) * (flutes ? cut[i % 4] : 0));
      return [x + r * sin(a), y + row[0], z + r * cos(a)];
    };
    const tone = (row, i) =>
      row[3] && flutes
        ? lit(row[2], 1.08 - 0.33 * cut[i % 4])
        : row[2].isColor
          ? row[2]
          : new T.Color(row[2]);
    for (let j = 1; j < rows.length; j++)
      for (let i = 0; i < m; i++) {
        const a = rows[j - 1],
          b = rows[j],
          k = i + 1;
        for (const [r, q] of [
          [a, i],
          [a, k],
          [b, k],
          [a, i],
          [b, k],
          [b, i],
        ]) {
          p.push(...at(r, q));
          c.push(tone(r, q));
        }
      }
    for (const [row, s] of [
      [rows[0], 1],
      [rows.at(-1), 0],
    ])
      for (let i = 0; i < m; i++) {
        const o = [x, y + row[0], z],
          u = at(row, i),
          w = at(row, i + 1);
        p.push(...o, ...(s ? w : u), ...(s ? u : w));
        c.push(tone(row, i), tone(row, i), tone(row, i));
      }
    emit(p, c, { crease: flutes ? 30 : 42 });
  }
  // Swept wire with a radius at every knot, tapered to a point if asked.
  function wire(c, path, r, { n = 6, steps = 5, ends = [1, 1], crease = 60 } = {}) {
    const curve = new T.CatmullRomCurve3(
      path.map((q) => new T.Vector3(...q)),
      false,
      "centripetal",
    );
    const count = max(2, steps * (path.length - 1)),
      tone = dye(c);
    const frames = curve.computeFrenetFrames(count, false),
      rings = [];
    for (let j = 0; j <= count; j++) {
      const t = j / count,
        q = curve.getPointAt(t);
      const rad = r * (typeof ends === "function" ? ends(t) : lerp(ends[0], ends[1], t));
      rings.push(
        Array.from({ length: n }, (_, i) => {
          const a = (tau * i) / n;
          return q
            .clone()
            .addScaledVector(frames.normals[j], rad * cos(a))
            .addScaledVector(frames.binormals[j], rad * sin(a))
            .toArray();
        }),
      );
    }
    const p = [],
      col = [],
      put = (q) => {
        p.push(...q);
        col.push(tone(...q));
      };
    for (let j = 1; j <= count; j++)
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n,
          a = rings[j - 1],
          b = rings[j];
        for (const q of [a[i], b[i], b[k], a[i], b[k], a[k]]) put(q);
      }
    for (let i = 1; i < n - 1; i++) {
      for (const q of [rings[0][0], rings[0][i], rings[0][i + 1]]) put(q);
      for (const q of [rings[count][0], rings[count][i + 1], rings[count][i]]) put(q);
    }
    emit(p, col, { crease });
  }
  // Cut-glass crystal: six flats, an off-centre table and a pale tip.
  function crystal(
    x,
    y,
    z,
    r,
    h,
    { lean = 0, turn: yaw = 0, foot = sapphire, body = cyan, tip = rime, n = 6 } = {},
  ) {
    at(
      x,
      y,
      z,
      () => {
        const p = [],
          c = [],
          a = (i) => (tau * i) / n;
        const f = (i) => 1 + 0.16 * sin(i * 2.7 + yaw * 5);
        const low = (i) => [r * 0.72 * cos(a(i)) * f(i % n), -0.06, r * 0.72 * sin(a(i)) * f(i % n)];
        const up = (i) => [
          r * cos(a(i)) * f(i % n),
          h * (0.64 + 0.09 * sin((i % n) * 2.1 + yaw)),
          r * sin(a(i)) * f(i % n),
        ];
        const top = [r * 0.12, h, -r * 0.08];
        const F = new T.Color(foot),
          B = new T.Color(body),
          P = tip.isColor ? tip : new T.Color(tip);
        for (let i = 0; i < n; i++) {
          const k = [0.8, 1.1, 0.92, 1.22, 0.86, 1.04][i % 6],
            b = B.clone().multiplyScalar(k),
            e = P.clone().multiplyScalar(k);
          p.push(
            ...low(i),
            ...up(i),
            ...up(i + 1),
            ...low(i),
            ...up(i + 1),
            ...low(i + 1),
            ...up(i),
            ...top,
            ...up(i + 1),
          );
          c.push(F, b, b, F, b, F, b, e, b);
        }
        emit(p, c, { crease: 4 });
      },
      { yaw, roll: lean },
    );
  }
  function cluster(x, y, z, size, count = 6, palette = {}) {
    const phase = range(0, tau);
    for (let i = 0; i < count; i++) {
      const a = phase + i * 2.4,
        d = size * 0.42 * Math.sqrt(i / count);
      const h = size * (1.25 - (0.85 * i) / count) * range(0.85, 1.15);
      crystal(x + d * cos(a), y, z + d * sin(a), h * range(0.15, 0.21), h, {
        lean: (-0.55 * d) / size - range(0, 0.2) * (i > 0),
        turn: -a,
        ...palette,
      });
    }
  }
  const poly = (pts) => new T.Shape(pts.map((q) => new T.Vector2(...q)));
  // Low relief cast from an outline: x across, y up, z out of the face.
  function cast(c, outline, depth, bevel = 0.02, holes = [], options = {}) {
    const s = outline.isShape ? outline : poly(outline);
    for (const h of holes) s.holes.push(h.isShape ? h : poly(h));
    shape(
      new T.ExtrudeGeometry(s, {
        depth: max(0.001, depth - 2 * bevel),
        bevelEnabled: bevel > 0,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelOffset: -bevel,
        bevelSegments: 1,
        curveSegments: 14,
        ...options,
      }),
      c,
    );
  }
  // Flush inlay, laid face up. Points are plan coordinates.
  function inlay(c, y, pts) {
    const f = dye(c),
      p = [],
      col = [];
    for (const t of T.ShapeUtils.triangulateShape(
      pts.map((q) => new T.Vector2(...q)),
      [],
    ))
      for (const i of t) {
        p.push(pts[i][0], y, pts[i][1]);
        col.push(f(pts[i][0], y, pts[i][1]));
      }
    emit(p, col, { hint: [0, 1, 0] });
  }
  const strip = (c, y, a, b, w) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1,
      u = (((b[1] - a[1]) / l) * w) / 2,
      t = (((a[0] - b[0]) / l) * w) / 2;
    inlay(c, y, [
      [a[0] + u, a[1] + t],
      [b[0] + u, b[1] + t],
      [b[0] - u, b[1] - t],
      [a[0] - u, a[1] - t],
    ]);
  };
  const ring = (c, y, x, z, r, w, n = 56, a0 = 0, a1 = tau) => {
    const tone = c.isColor ? c : new T.Color(c);
    sheet(
      n,
      1,
      (u, t) => {
        const a = lerp(a0, a1, u),
          q = r + (t - 0.5) * w;
        return [x + q * cos(a), y, z + q * sin(a), lit(tone, 1 + 0.16 * cos(a * 2 + 1))];
      },
      { hint: [0, 1, 0] },
    );
  };

  const grain = (x, z) =>
    0.5 * sin(3.1 * x + 1.7 * z + 1.2 * sin(z * 2.3)) +
    0.3 * sin(7.3 * z - 4.1 * x) +
    0.2 * sin(13 * x + 9 * z);
  // Rime grows from Glacia's end. It is a wash on upward faces, never a
  // flat overlay, so every moulding keeps its own edge under the frost.
  const cold = (z) => smooth(z, 5.2, 13.2);
  const frost =
    (amount = 1) =>
    (c, x, y, z, nx, ny) => {
      if (c.r + c.g + c.b < 0.36) return c;
      const k =
        amount *
        (0.1 + 0.9 * cold(z)) *
        smooth(ny + 0.5 * grain(x * 2.6, z * 2.6 + y * 3) + 0.34 * cold(z), 0.98, 1.2);
      return k > 0.01 ? mix(c, rime, k) : c;
    };
  const polish = (x, z) => {
    const s = sin(2.3 * z + 1.35 * x) + 0.45 * sin(5.1 * z - 2 * x + 1);
    return 0.86 + 0.16 * s + 0.3 * exp(-((s - 1.1) ** 2) * 9);
  };
  const metal =
    (c, k = 1) =>
    (x, y, z) =>
      lit(c, k * (0.9 + 0.14 * sin(9 * x + 7 * y + 5 * z)));

  // Six barbed arms, used in the paving, arches and lantern collars.
  function flake(arm, r) {
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6 + PI / 6,
        u = cos(a),
        w = sin(a);
      arm([0, 0], [r * u, r * w], 1);
      for (const [d, l] of [
        [0.42, 0.3],
        [0.68, 0.22],
      ])
        for (const s of sides) {
          const b = a + (s * tau) / 6;
          arm([r * d * u, r * d * w], [r * (d * u + l * cos(b)), r * (d * w + l * sin(b))], 0.72);
        }
    }
  }

  // ---- Paving
  const runnerWest = mid - 0.9,
    runnerEast = mid + 0.9;
  part(
    "Bridge • ivory treads",
    flat,
    () => {
      // Three courses of treads, half a tile deep, as on the cartridge.
      for (let i = 0; i < 17; i++) {
        const z = ledge + 0.25 + i * 0.5;
        if (z > end + 1.05) break;
        for (const s of sides) {
          const x = mid + s * 1.205,
            base = mix(ivory, i % 2 ? 0xc9dcf0 : 0xf3dfc8, 0.42 + 0.2 * sin(i * 2.4 + s));
          block(
            (a, b, c) => lit(base, 0.98 + 0.07 * grain(a * 2, c * 2)),
            x,
            -0.07,
            z,
            0.585,
            0.14,
            0.478,
            0.03,
            lit(lilac, 0.6),
          );
        }
      }
      block(lit(indigo, 0.55), mid, -0.21, (ledge + end + 1) / 2, 3.1, 0.2, end + 1 - ledge, 0.02);
    },
    (c, x, y, z, nx, ny) => {
      const shade = 0.74 + 0.26 * smooth(abs(x - mid), 1.53, 1.28);
      return frost(0.55)(c.clone().multiplyScalar(ny > 0.5 ? shade : 0.8), x, y, z, nx, ny);
    },
  );

  part("Platform • jade and winter-blue marble", flat, () => {
    // Rows 3 and 4 are different stones in the original paving.
    for (let j = 0; j < 6; j++) {
      const z = 2.75 + j * 0.5;
      for (let i = -1; i < 13; i++) {
        const x = -0.5 + (i + (j % 2 ? 0.5 : 0)) * 0.96 + 0.1;
        const a = max(-0.72, x - 0.48),
          b = min(10.72, x + 0.48);
        if (b - a < 0.04) continue;
        const stone = j < 2 ? jade : j < 5 ? 0xbcd5f0 : 0x7f93bd;
        const base = mix(stone, [rime, lilac, ivory][(i * 5 + j * 2 + 9) % 3], 0.2 + 0.16 * sin(i * 4 + j));
        const cols = 4,
          inset = 0.012;
        // Subdivided faces hold the light pool and marble veins.
        sheet(
          cols,
          3,
          (u, t) => {
            const X = lerp(a + inset, b - inset, u),
              Z = lerp(z - 0.238, z + 0.238, t);
            const vein = exp(-(sin(4.4 * X + 6 * Z + 1.6 * sin(3 * X + j)) ** 2) * 26);
            const pool = 0.78 + 0.3 * exp(-((X - mid) ** 2) * 0.22) - 0.2 * exp(-max(0, Z - 2.36) * 3.2);
            return [X, 0, Z, lit(mix(base, ivory, 0.3 * vein), pool)];
          },
          { hint: [0, 1, 0] },
        );
      }
    }
    block(lit(indigo, 0.62), mid, -0.17, 4, 11.5, 0.32, 3.12, 0.04);
  });
  part("Platform • brass fillets and pearl studs", gloss, () => {
    for (const z of [2.52, 3.5, 5])
      for (const [a, b] of [
        [-0.7, z === 3.5 ? mid - 1.44 : runnerWest],
        [z === 3.5 ? mid + 1.44 : runnerEast, 10.7],
      ])
        strip((x, y, c) => lit(brass, polish(x * 2, c)), 0.006, [a, z], [b, z], 0.055);
    for (const z of [3, 4, 4.5])
      for (let i = 0; i < 45; i++) {
        const x = -0.6 + i * 0.25;
        if (abs(x - mid) < (z === 4.5 ? 1 : 1.5)) continue;
        const r = i % 4 ? 0.021 : 0.035;
        inlay(
          i % 4 ? 0x6d8fae : gold,
          0.007,
          Array.from({ length: 6 }, (_, k) => [x + r * cos((k * tau) / 6), z + r * sin((k * tau) / 6)]),
        );
      }
  });

  // The procession runner. Its border teeth are cut through the brass, with
  // dark enamel below, and all point to the next Champion's chamber.
  const start = door.z + 0.3,
    stop = end + 1.02;
  part("Runner • polished brass", flat, () => {
    sheet(
      14,
      round((stop - start) * 10),
      (u, t) => {
        const x = lerp(runnerWest, runnerEast, u),
          z = lerp(start, stop, t);
        const plate = abs(((z + 100) % 1) - 0.5) > 0.478 ? 0.52 : 1,
          tone = mix(bronze, 0xf0a232, 0.86 + 0.1 * grain(x * 3, z * 2));
        return [x, 0.012, z, lit(tone, plate * polish(x, z))];
      },
      { hint: [0, 1, 0] },
    );
    for (const s of sides)
      sheet(
        1,
        40,
        (u, t) => [mid + s * (0.9 + u * 0.018), 0.012 - 0.03 * u, lerp(start, stop, t), new T.Color(gilt)],
        { hint: [s, 0.4, 0] },
      );
  });
  part("Runner • enamel chevrons and frost ferns", flat, () => {
    for (const s of sides) {
      const x = mid + s * 0.735,
        w = 0.125;
      inlay(night, 0.017, [
        [x - w, start],
        [x + w, start],
        [x + w, stop],
        [x - w, stop],
      ]);
      for (const e of sides)
        strip(gilt, 0.022, [x + e * (w + 0.012), start], [x + e * (w + 0.012), stop], 0.026);
      const n = floor((stop - start) / 0.25);
      for (let i = 0; i < n; i++) {
        const z = start + 0.14 + i * 0.25,
          c = i % 4 === 3 ? coral : i % 2 ? gold : gilt;
        inlay(c, 0.022, [
          [x - w * 0.86, z + 0.1],
          [x, z],
          [x + w * 0.86, z + 0.1],
          [x + w * 0.86, z + 0.19],
          [x, z + 0.09],
          [x - w * 0.86, z + 0.19],
        ]);
      }
    }
    // Slender frost sprays, one on every second plate.
    for (const z of [6.5, 8.5, 10.5, 12.5]) {
      inlay(
        night,
        0.018,
        Array.from({ length: 36 }, (_, i) => [
          mid + 0.47 * cos((i * tau) / 36),
          z + 0.47 * sin((i * tau) / 36),
        ]),
      );
      ring(gilt, 0.023, mid, z, 0.47, 0.034);
      ring(coral, 0.023, mid, z, 0.415, 0.018);
      flake(
        (a, b, k) =>
          strip(
            k === 1 ? ice : cyan,
            k === 1 ? 0.028 : 0.025,
            [mid + a[0], z + a[1]],
            [mid + b[0], z + b[1]],
            0.042 * k,
          ),
        0.36,
      );
      inlay(
        ivory,
        0.032,
        Array.from({ length: 6 }, (_, i) => [
          mid + 0.075 * cos((i * tau) / 6),
          z + 0.075 * sin((i * tau) / 6),
        ]),
      );
    }
    for (const z of [5.5, 7.5, 9.5, 11.5])
      for (const s of [-1])
        for (let i = 0; i < 5; i++) {
          const u = z + 0.26 + s * i * 0.115,
            l = 0.24 - 0.037 * i;
          for (const e of sides)
            inlay(i ? 0x9a5b28 : coral, 0.018, [
              [mid, u + s * 0.13],
              [mid + e * l, u],
              [mid + e * l * 0.86, u - s * 0.045],
              [mid, u + s * 0.065],
            ]);
        }
  });
  const hub = 3.7;
  part("Snow court • great star medallion", flat, () => {
    const disc = (c, y, r) =>
      inlay(
        c,
        y,
        Array.from({ length: 64 }, (_, i) => [mid + r * cos((i * tau) / 64), hub + r * sin((i * tau) / 64)]),
      );
    disc(bronze, 0.024, 1.42);
    disc(night, 0.028, 1.3);
    ring(gilt, 0.033, mid, hub, 1.385, 0.05, 72);
    ring(coral, 0.033, mid, hub, 1.235, 0.034, 72);
    for (let i = 0; i < 48; i++) {
      const a = (i * tau) / 48,
        r = i % 4 ? 0.024 : 0.042;
      inlay(
        i % 4 ? cyan : gilt,
        0.034,
        Array.from({ length: 5 }, (_, k) => [
          mid + 1.13 * cos(a) + r * cos((k * tau) / 5),
          hub + 1.13 * sin(a) + r * sin((k * tau) / 5),
        ]),
      );
    }
    // Two-tone folded petals make the flush star read as cut stone.
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12 + PI / 6,
        long = i % 2 === 0,
        r = long ? 1.04 : 0.66,
        w = long ? 0.15 : 0.13,
        d = long ? 0.46 : 0.36;
      const tip = [mid + r * cos(a), hub + r * sin(a)],
        o = [mid, hub],
        y = long ? 0.037 : 0.033;
      for (const s of sides)
        inlay(long ? (s > 0 ? rime : azure) : s > 0 ? gold : bronze, y, [
          o,
          [mid + d * cos(a) - s * w * sin(a), hub + d * sin(a) + s * w * cos(a)],
          tip,
        ]);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6 + PI / 6;
      for (const s of sides)
        for (const [d, l] of [
          [0.66, 0.2],
          [0.84, 0.13],
        ])
          strip(
            ice,
            0.035,
            [mid + d * cos(a), hub + d * sin(a)],
            [mid + d * cos(a) + l * cos(a + s * 1), hub + d * sin(a) + l * sin(a + s * 1)],
            0.036,
          );
    }
    disc(gilt, 0.042, 0.21);
    disc(sapphire, 0.046, 0.165);
    disc(ice, 0.05, 0.085);
  });

  // ---- Rails. The coral handrail is the silhouette of the original map.
  const posts = [5.55, 8.2, 10.85, 13.4];
  part(
    "Rails • coral lacquer and gilt",
    flat,
    () => {
      for (const s of sides) {
        const x = mid + 2 * s - s * 0.1,
          a = posts[0],
          b = posts.at(-1),
          l = b - a,
          m = (a + b) / 2;
        block(ink, x, -0.08, m, 0.62, 0.3, l + 0.3, 0.04, night);
        block(sapphire, x, 0.11, m, 0.5, 0.12, l + 0.2, 0.035, indigo);
        block(brass, x, 0.185, m, 0.42, 0.04, l + 0.2, 0.015);
        block(bronze, x, 0.545, m, 0.34, 0.05, l, 0.015);
        at(x, 0.57, 0, () => {
          // A rounded rail with a gold bead along each shoulder.
          const n = 9;
          sheet(
            n,
            130,
            (u, t) => {
              const q = PI * u;
              return [0.215 * cos(q), 0.155 * sin(q), lerp(a, b, t), lit(coral, 0.82 + 0.3 * sin(q))];
            },
            { hint: [0, 1, 0] },
          );
          for (const e of sides)
            wire(
              gilt,
              [
                [e * 0.2, 0.025, a],
                [e * 0.2, 0.025, m],
                [e * 0.2, 0.025, b],
              ],
              0.028,
              { steps: 2 },
            );
          for (let z = a + 0.33; z < b - 0.2; z += 0.331)
            if (posts.every((p) => abs(p - z) > 0.25))
              inlay(gold, 0.161, [
                [-0.05, z],
                [0, z - 0.085],
                [0.05, z],
                [0, z + 0.085],
              ]);
        });
      }
    },
    frost(0.95),
  );
  part("Rails • ice balusters", gloss, () => {
    for (const s of sides)
      for (let i = 0; i < 48; i++) {
        const z = posts[0] + 0.24 + i * 0.162,
          x = mid + 1.9 * s;
        if (z > posts.at(-1) - 0.15 || posts.some((p) => abs(p - z) < 0.2)) continue;
        turn(
          x,
          0.2,
          z,
          [
            [0, 0.055, sapphire],
            [0.1, 0.064, cyan],
            [0.17, 0.034, ice],
            [0.25, 0.058, ice],
            [0.34, 0.04, rime],
          ],
          6,
        );
      }
  });
  function claw(x, y, z, size) {
    // Four gilt talons close around a single cut stone.
    turn(
      x,
      y,
      z,
      [
        [0, 0.2 * size, bronze],
        [0.05 * size, 0.25 * size, brass],
        [0.1 * size, 0.15 * size, gold],
        [0.19 * size, 0.19 * size, gilt],
        [0.23 * size, 0.1 * size, brass],
      ],
      14,
    );
    for (let i = 0; i < 4; i++) {
      const a = i * half + PI / 4,
        u = cos(a) * size,
        w = sin(a) * size;
      wire(
        metal(gold),
        [
          [x + 0.13 * u, y + 0.15 * size, z + 0.13 * w],
          [x + 0.33 * u, y + 0.27 * size, z + 0.33 * w],
          [x + 0.345 * u, y + 0.53 * size, z + 0.345 * w],
          [x + 0.2 * u, y + 0.78 * size, z + 0.2 * w],
        ],
        0.05 * size,
        { ends: (t) => 1.1 - 0.75 * t, steps: 4 },
      );
    }
  }
  const lights = [];
  function light(x, y, z, size) {
    lights.push([
      ...v
        .set(x, y + 0.47 * size, z)
        .applyMatrix4(frame)
        .toArray(),
      size,
    ]);
    claw(x, y, z, size);
  }
  part(
    "Rails • newels",
    flat,
    () => {
      for (const s of sides)
        for (const [i, z] of posts.entries()) {
          const x = mid + 1.9 * s,
            big = i === 0 || i === 3;
          block(night, x, 0.1, z, 0.56, 0.5, 0.46, 0.05, ink);
          block(sapphire, x, 0.48, z, 0.46, 0.34, 0.4, 0.05);
          block(brass, x, 0.67, z, 0.54, 0.08, 0.47, 0.03);
          block(coral, x, 0.735, z, 0.44, 0.07, 0.38, 0.025);
          at(x, 0.48, z + 0.2, () =>
            cast(
              gilt,
              [
                [-0.09, 0],
                [0, -0.12],
                [0.09, 0],
                [0, 0.12],
              ],
              0.05,
              0.014,
            ),
          );
          light(x, 0.77, z, big ? 0.56 : 0.42);
        }
    },
    frost(0.7),
  );

  // ---- Glacier below
  const rock = (x, y, z) => mix(mix(0x33357a, 0x4a7fbd, sat(0.5 + 0.5 * grain(x + y, z - y))), cyan, 0.14);
  // Hairline fractures wander over the ice and fork into one another.
  part("Frozen basin", bright, () => {
    const pools = bays.flatMap((z) => sides.map((s) => [mid + 3.7 * s, z + 0.5]));
    for (let k = 0; k < 3; k++)
      sheet(
        70,
        24,
        (u, t) => {
          const x = lerp(-1.7, 11.7, u),
            z = lerp(5.1 + k * 3.9, 9 + k * 3.9, t);
          const swirl = sin(1.7 * x + 1.3 * sin(z * 0.9)) * cos(1.2 * z - 0.7 * x);
          let k2 = 0.8;
          for (const [a, b] of pools) k2 += 0.55 * exp(-((x - a) ** 2 + (z - b) ** 2) * 0.9);
          const under = lerp(0.45, 1, smooth(abs(x - mid), 1.7, 2.9));
          return [
            x,
            lake + 0.02 * swirl,
            z,
            mix(0x175c9c, 0x2fb4d2, 0.45 + 0.4 * swirl).multiplyScalar(k2 * under),
          ];
        },
        { hint: [0, 1, 0] },
      );
    const crack = (x, z, a, n, w) => {
      for (let i = 0; i < n; i++) {
        const l = range(0.16, 0.42),
          b = a + range(-0.62, 0.62),
          u = x + l * cos(b),
          t = z + l * sin(b);
        if (abs(u - mid) > 6.4 || t > 16.6 || t < 5.4) return;
        strip(lit(rime, lerp(1.1, 0.75, i / n)), lake + 0.028, [x, z], [u, t], w * (1 - (0.7 * i) / n));
        strip(
          lit(cyan, 0.9),
          lake + 0.024,
          [x + 0.03, z + 0.03],
          [u + 0.03, t + 0.03],
          w * 2.6 * (1 - (0.7 * i) / n),
        );
        if (random() < 0.3 && n > 4) crack(u, t, b + (random() < 0.5 ? 0.9 : -0.9), n >> 1, w * 0.6);
        x = u;
        z = t;
      }
    };
    for (const s of sides)
      for (let i = 0; i < 15; i++)
        crack(mid + s * range(2.4, 5.4), 6.4 + i * 0.68, range(0, tau), 9, range(0.014, 0.027));
  });
  part("Basin front • quarried ice", flat, () => {
    // Sawn blocks close the basin, some lifted by the freeze.
    for (let x = -1.7; x < 11.65;) {
      const w = min(11.7 - x, range(0.45, 0.95)),
        lift = range(-0.05, 0.13),
        z = 16.72 + range(-0.06, 0.06);
      const band = (a, y) =>
        mix(
          mix(0x8fdcf4, azure, (lake - y) * 1.7 + 0.2 + 0.2 * sin(a * 5)),
          night,
          max(0, lake - y - 0.35) * 1.1,
        );
      block(band, x + w / 2, lake - 0.62 + lift, z, w - 0.035, 1.3, 0.62, 0.06, night);
      x += w;
    }
  });
  part(
    "Basin banks • blue ice and snow",
    flat,
    () => {
      // Banks close the diorama at either side without reaching the arches.
      // Wind-cut shelves are faceted, and snow lies on every level face.
      const crest = (z, s) =>
        -0.75 + 0.42 * abs(sin(z * 0.95 + s)) + 0.3 * abs(sin(z * 2.3 - s)) - 1.2 * smooth(z, 14, 16.9);
      for (const s of sides)
        for (let k = 0; k < 2; k++)
          sheet(
            15,
            34,
            (u, t, i, j) => {
              const z = lerp(5.3 + k * 5.8, 11.1 + k * 5.8, t),
                h = u * 3,
                step = floor(h),
                f = h - step;
              const up = min(1, (step + smooth(f, 0.3, 1)) / 2.7),
                g = grain(z * 1.4 + step * 3 + s, step * 2.3);
              const x = mid + s * (4.7 + 2.05 * u + 0.24 * g * (1 - u)) + 0.05 * sin(i * 7 + j * 5);
              const y = lerp(lake - 0.08, crest(z, s), up) + 0.1 * g * sin(PI * u);
              return [x, y, z + 0.06 * sin(j * 3 + i * 5) * (t > 0 && t < 1), rock(x, y, z)];
            },
            { hint: [-s * 0.5, 1, 0], crease: 13 },
          );
      for (const s of sides)
        sheet(
          30,
          6,
          (u, t) => {
            const z = lerp(5.3, 16.9, u);
            return [
              mid + s * 6.75,
              lerp(crest(z, s), lake - 1.3, t),
              z,
              lit(mix(azure, sapphire, t * 2), 0.9 - 0.5 * t),
            ];
          },
          { hint: [s, 0, 0] },
        );
    },
    (c, x, y, z, nx, ny) =>
      mix(
        c.clone().multiplyScalar(0.72 + 0.4 * smooth(y, lake, -0.4)),
        0xd3edfb,
        0.9 * smooth(ny + 0.1 * grain(x * 1.6, z * 1.6), 0.66, 0.9) * smooth(y, lake + 0.2, lake + 0.9),
      ),
  );
  part("Basin banks • ice spires", gloss, () => {
    for (const s of sides)
      for (let i = 0; i < 10; i++) {
        const z = 6 + i * 1.02 + range(-0.2, 0.2);
        cluster(
          mid + s * range(5.7, 6.4),
          lerp(-1.1, -1.9, smooth(z, 13.6, 16)),
          z,
          range(0.7, 1.35),
          6,
          i % 3 === 1 ? { body: lilac, foot: indigo, tip: ice } : {},
        );
      }
  });
  part(
    "Platform cliff • coursed masonry",
    flat,
    () => {
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 9; i++) {
          const w = 1.42,
            x = -0.85 + (i + (j % 2 ? 0.5 : 0)) * w,
            y = -0.55 - j * 0.46;
          if (x < -0.9 || x > 10.9) continue;
          const c = mix(mix(sapphire, indigo, 0.3 + 0.4 * random()), night, j * 0.17);
          at(x, y, 5.42 + 0.05 * random(), () => block(c, 0, 0, 0, w - 0.05, 0.2, 0.42, 0.045), {
            pitch: half,
          });
        }
      block(night, mid, -1.4, 5.1, 12.6, 2.5, 0.6, 0.02);
      // A moulded lip carries the platform out over the drop.
      for (const [c, y, h, d] of [
        [ink, -0.3, 0.16, 5.68],
        [brass, -0.2, 0.06, 5.76],
        [sapphire, -0.1, 0.16, 5.7],
      ])
        for (const s of sides) block(c, mid + s * 4.08, y, d - 0.3, 4.0, h, 0.64, 0.025);
    },
    frost(0.5),
  );
  part(
    "Platform balustrade",
    flat,
    () => {
      for (const s of sides) {
        const x = mid + s * 4.07,
          w = 3.35;
        block(indigo, x, 0.08, 5.42, w, 0.18, 0.36, 0.035, ink);
        block(brass, x, 0.19, 5.42, w - 0.06, 0.04, 0.28, 0.012);
        block(coral, x, 0.57, 5.42, w, 0.1, 0.27, 0.035, ember);
        block(gilt, x, 0.505, 5.42, w - 0.04, 0.035, 0.3, 0.012);
        const e = mid + s * 5.7;
        block(night, e, 0.2, 5.42, 0.42, 0.6, 0.46, 0.045);
        block(brass, e, 0.53, 5.42, 0.5, 0.07, 0.52, 0.025);
        light(e, 0.56, 5.42, 0.5);
      }
    },
    (c, x, y, z, nx, ny) => (ny > 0.7 && y > 0.6 && grain(x * 3, 1) > 0.32 ? mix(c, rime, 0.75) : c),
  );
  part("Platform balustrade • ice", gloss, () => {
    for (const s of sides)
      for (let i = 0; i < 15; i++) {
        const x = mid + s * (2.52 + i * 0.213);
        turn(
          x,
          0.21,
          5.42,
          [
            [0, 0.05, sapphire],
            [0.08, 0.062, cyan],
            [0.14, 0.032, ice],
            [0.21, 0.056, ice],
            [0.29, 0.036, rime],
          ],
          6,
        );
      }
  });
  // Meltwater froze as it left two spouts in the cliff.
  part("Frozen falls", gloss, () => {
    for (const s of sides) {
      const cx = mid + s * 3.55;
      for (let layer = 0; layer < 2; layer++)
        sheet(
          26,
          16,
          (u, t) => {
            const w = (0.62 - layer * 0.2) * (1 + 0.5 * t * t),
              a = (u - 0.5) * 2,
              x = cx + a * w;
            const rib = abs(sin(u * PI * (7 - layer * 2) + layer)),
              drop = t ** 1.25;
            const y = lerp(-0.24, lake - 0.02, drop) + 0.05 * sin(u * 40) * t * (1 - t);
            const z =
              5.68 +
              layer * 0.13 +
              (0.1 + 0.26 * t + 0.62 * t ** 5) * Math.sqrt(max(0, 1 - a * a * 0.9)) +
              0.1 * rib * (1 - 0.4 * t);
            return [
              x,
              y,
              z,
              lit(
                mix(mix(azure, ice, rib * 0.85 + 0.1), rime, 0.3 * (1 - t) + 0.7 * t ** 6),
                0.82 + 0.34 * rib,
              ),
            ];
          },
          { hint: [0, 0.3, 1], crease: 50 },
        );
      for (let i = 0; i < 12; i++) {
        const a = (PI * i) / 11,
          r = range(0.55, 0.95);
        crystal(
          cx + 1.02 * r * cos(a) * 1.15,
          lake - 0.02,
          6.42 + 0.42 * r * sin(a),
          range(0.08, 0.15),
          range(0.22, 0.55),
          { lean: -0.4 * cos(a), body: ice, foot: azure },
        );
      }
    }
    // Uneven icicles under the lip.
    for (const s of sides)
      for (let i = 0; i < 22; i++) {
        const x = mid + s * (2.35 + i * 0.165 + range(-0.05, 0.05)),
          h = range(0.18, 0.5) + 0.4 * exp(-((i - 16) ** 2) * 0.08);
        turn(
          x,
          -0.36 - h,
          5.92,
          [
            [0, 0.006, rime],
            [h * 0.55, 0.03, ice],
            [h, 0.062, ice],
          ],
          5,
        );
      }
  });

  // ---- Gilded screens with ice filigree, three bays on each side
  const inner = 2.75,
    outer = 4.72;
  const span = (inner + outer) / 2,
    wide = (outer - inner) / 2 - 0.17,
    spring = 1.28,
    rise = 1.42;
  // Pointed arch: two arcs struck from opposite sides of the centre line.
  function lancet(w, h, n = 12) {
    const k = (h * h - w * w) / (2 * w),
      r = w + k,
      top = Math.atan2(h, k),
      pts = [];
    for (let i = 0; i <= n; i++) {
      const a = (top * i) / n;
      pts.push([-k + r * cos(a), r * sin(a)]);
    }
    return [
      ...pts,
      ...pts
        .slice(0, -1)
        .reverse()
        .map(([x, y]) => [-x, y]),
    ];
  }
  part(
    "Glacial arcade • fluted columns",
    flat,
    () => {
      for (const s of sides)
        for (const z of bays)
          for (const d of [inner, outer]) {
            const x = mid + s * d,
              r = d === inner ? 0.225 : 0.2,
              deep = lit(sapphire, 0.5);
            turn(
              x,
              lake - 0.05,
              z,
              [
                [0, r * 1.9, ink],
                [0.2, r * 1.9, night],
                [0.24, r * 1.65, brass],
                [0.32, r * 1.7, gold],
                [0.38, r * 1.3, bronze],
              ],
              16,
            );
            turn(
              x,
              lake + 0.3,
              z,
              [
                [0, r * 1.12, deep, 0.17],
                [1.3, r * 1.06, sapphire, 0.17],
                [3.3, r, mix(ivory, ice, 0.34), 0.17],
              ],
              20,
              10,
            );
            turn(
              x,
              spring - 0.48,
              z,
              [
                [0, r * 1.02, bronze],
                [0.04, r * 1.25, gold],
                [0.09, r * 1.06, brass],
                [0.14, r * 1.02, coral],
                [0.24, r * 1.16, coral],
                [0.28, r * 1.45, gilt],
                [0.35, r * 1.6, brass],
                [0.39, r * 1.6, gold],
              ],
              18,
            );
            block(night, x, spring - 0.02, z, r * 3.1, 0.13, r * 3.1, 0.03);
            // Eight curling leaves on the bell of each capital.
            for (let i = 0; i < 8; i++) {
              const a = (i * tau) / 8,
                u = sin(a) * r,
                w = cos(a) * r;
              wire(
                gold,
                [
                  [x + u, spring - 0.4, z + w],
                  [x + 1.32 * u, spring - 0.24, z + 1.32 * w],
                  [x + 1.86 * u, spring - 0.15, z + 1.86 * w],
                  [x + 1.95 * u, spring - 0.25, z + 1.95 * w],
                ],
                0.036,
                { n: 5, steps: 3, ends: (t) => 1.15 - 0.6 * t },
              );
            }
          }
    },
    frost(0.7),
  );
  part(
    "Glacial arcade • gilded arches",
    flat,
    () => {
      for (const s of sides)
        for (const z of bays)
          at(mid + s * span, spring + 0.04, z, () => {
            const loop = (w) => lancet(wide + w, rise + w * 1.25);
            const band = (c, a, b, depth, bevel) =>
              at(0, 0, -depth / 2, () => cast(c, [...loop(b), ...loop(a).reverse()], depth, bevel));
            band(metal(bronze), 0, 0.19, 0.24, 0.02);
            band(metal(gold), 0.035, 0.13, 0.31, 0.03);
            band(metal(gilt), 0.16, 0.205, 0.29, 0.015);
            // Crockets climb both haunches to a clasped light at the apex.
            for (const e of sides)
              for (let i = 1; i < 6; i++) {
                const q = loop(0.2)[round(i * 2)],
                  u = e * q[0],
                  y = q[1];
                wire(
                  gold,
                  [
                    [u, y - 0.02, 0],
                    [u + e * 0.09, y + 0.05, 0],
                    [u + e * 0.1, y + 0.15, 0],
                    [u + e * 0.02, y + 0.17, 0],
                  ],
                  0.04,
                  { n: 5, steps: 3, ends: (t) => 1.1 - 0.75 * t },
                );
              }
            light(0, rise + 0.2, 0, 0.5);
            for (const e of sides) {
              const x = (e * (outer - inner)) / 2;
              turn(
                x,
                0,
                0,
                [
                  [0, 0.16, night],
                  [0.3, 0.13, sapphire],
                  [0.33, 0.19, gold],
                  [0.4, 0.17, brass],
                  [0.46, 0.1, gold],
                ],
                12,
              );
              // Coral cabochons repeat the studs of the original wall.
              turn(
                x,
                0.46,
                0,
                [
                  [0, 0.09, ember],
                  [0.1, 0.11, coral],
                  [0.2, 0.07, apricot],
                  [0.27, 0.01, gilt],
                ],
                10,
              );
            }
          });
    },
    frost(0.62),
  );
  part("Glacial arcade • ice filigree", gloss, () => {
    for (const s of sides)
      for (const [b, z] of bays.entries())
        at(mid + s * span, spring + 0.04, z, () => {
          const hue = (x, y) => mix(ice, rime, 0.5 + 0.5 * sin(8 * x + 5 * y));
          // Rosette, bound to the arch by paired scrolls and frost ferns.
          const cy = 0.73,
            r = 0.36;
          wire(
            hue,
            Array.from({ length: 25 }, (_, i) => [r * cos((i * tau) / 24), cy + r * sin((i * tau) / 24), 0]),
            0.032,
            { n: 5, steps: 2 },
          );
          flake(
            (a, c, k) =>
              wire(
                k === 1 ? rime : ice,
                [
                  [a[0], cy + a[1], 0.01],
                  [(a[0] + c[0]) / 2, cy + (a[1] + c[1]) / 2, 0.012],
                  [c[0], cy + c[1], 0.01],
                ],
                0.026 * k,
                { n: 5, steps: 1 },
              ),
            r * 0.95,
          );
          for (const e of sides) {
            const scroll = (cx, y, q, dir, turns = 1.35) =>
              wire(
                hue,
                Array.from({ length: 13 }, (_, i) => {
                  const t = i / 12,
                    a = dir * t * turns * tau + (dir > 0 ? -half : half),
                    g = q * (1 - 0.8 * t);
                  return [e * (cx + g * cos(a)), y + g * sin(a), 0];
                }),
                0.029,
                { n: 5, steps: 2, ends: (t) => 1.15 - 0.5 * t },
              );
            scroll(0.44, 0.2, 0.19, 1);
            scroll(0.17, 0.17, 0.13, -1);
            scroll(0.13, 1.2, 0.075, 1, 1);
            wire(
              hue,
              [
                [e * wide, 0.02, 0],
                [e * 0.62, 0.3, 0],
                [e * 0.55, 0.62, 0],
                [e * 0.4, 0.98, 0],
                [e * 0.1, 1.32, 0],
              ],
              0.03,
              { n: 5, steps: 4 },
            );
            for (let i = 0; i < 5; i++) {
              const t = i / 4,
                x = lerp(0.62, 0.33, t),
                y = lerp(0.36, 1.02, t);
              wire(
                rime,
                [
                  [e * x, y, 0],
                  [e * (x + 0.06), y + 0.09, 0.02],
                  [e * (x + 0.08), y + 0.18, 0],
                ],
                0.022,
                { n: 4, steps: 2, ends: [1, 0.25] },
              );
            }
          }
          wire(
            hue,
            [
              [-wide - 0.02, 0, 0],
              [0, -0.03, 0],
              [wide + 0.02, 0, 0],
            ],
            0.04,
            { n: 6, steps: 5 },
          );
          // Points hanging from the tie beam. Glacia's end carries the longest.
          for (let i = -5; i <= 5; i++) {
            const h = (0.16 + 0.13 * b) * (1 - 0.1 * abs(i)) * range(0.7, 1.3);
            turn(
              i * 0.135,
              -0.02 - h,
              0,
              [
                [0, 0.005, rime],
                [h * 0.6, 0.025, ice],
                [h, 0.05, ice],
              ],
              5,
            );
          }
        });
  });
  part("Crystal gardens", gloss, () => {
    for (const s of sides)
      for (const [i, z] of bays.entries()) {
        cluster(mid + s * (3.72 + 0.2 * sin(i * 3)), lake, z + 1.15, 0.95 + 0.24 * i, 7);
        cluster(mid + s * 5.1, lake + 0.15, z - 0.75, 0.95 + 0.2 * i, 6, {
          body: lilac,
          foot: indigo,
          tip: ice,
        });
        cluster(mid + s * 2.72, lake, z + 1.45, 0.5 + 0.13 * i, 5, { body: ice, foot: azure });
      }
    for (const s of sides)
      for (const [i, z] of [14.6, 15.7].entries())
        cluster(mid + s * (3.3 + i * 1.3), lake, z, 1.3 - 0.3 * i, 8);
    // Small growths creep up the rail plinths, clear of the walking lane.
    for (const s of sides)
      for (let i = 0; i < 9; i++) {
        const z = 9.3 + i * 0.5 + range(-0.08, 0.08),
          k = cold(z);
        if (posts.some((p) => abs(p - z) < 0.3)) continue;
        cluster(mid + s * 2.23, -0.06, z, 0.2 + 0.2 * k, 4, { body: ice, foot: azure });
      }
  });

  // ---- The north wall and the way through to Drake
  const archR = 0.64,
    archY = 1.42,
    high = 3.42,
    panes = [1.5, 8.5];
  const doorway = (r, y = 0, n = 16) => [
    [r, y],
    ...Array.from({ length: n + 1 }, (_, i) => [r * cos((PI * i) / n), archY + r * sin((PI * i) / n)]),
    [-r, y],
  ];
  const pane = (w, y0, y1, h) => [[w, y0], ...lancet(w, h, 10).map(([x, y]) => [x, y1 + y]), [-w, y0]];
  part(
    "North wall • sapphire enamel",
    flat,
    () => {
      at(mid, 0, wall - 0.4, () => {
        const notch = doorway(archR, -0.2).reverse();
        const holes = [...panes.map((x) => pane(0.52, 0.86, 1.95, 0.74).map(([u, y]) => [u + x - mid, y]))];
        cast(
          (x, y) => mix(sapphire, y > 1.7 ? azure : indigo, abs(y - 1.7) * 0.22),
          [[-5.75, -0.2], ...notch, [5.75, -0.2], [5.75, high], [-5.75, high]],
          0.4,
          0.012,
          holes,
        );
      });
      // Coffered wainscot, with a scale pattern that builds toward the door.
      for (const [a, b] of [
        [-0.62, 0.2],
        [0.8, 2.2],
        [2.8, 3.86],
        [6.14, 7.2],
        [7.8, 9.2],
        [9.8, 10.62],
      ]) {
        const w = b - a,
          x = (a + b) / 2;
        at(x, 0.44, wall, () => {
          cast(
            night,
            [
              [-w / 2, -0.27],
              [w / 2, -0.27],
              [w / 2, 0.27],
              [-w / 2, 0.27],
            ],
            0.05,
            0.02,
          );
          cast(
            azure,
            [
              [-w / 2 + 0.07, -0.2],
              [w / 2 - 0.07, -0.2],
              [w / 2 - 0.07, 0.2],
              [-w / 2 + 0.07, 0.2],
            ],
            0.085,
            0.025,
          );
          const n = max(1, round(w / 0.36));
          for (let i = 0; i < n; i++)
            at(((i + 0.5 - n / 2) * (w - 0.16)) / n, 0, 0.08, () =>
              cast(
                i % 2 ? gold : ice,
                [
                  [-0.055, 0],
                  [0, -0.13],
                  [0.055, 0],
                  [0, 0.13],
                ],
                0.035,
                0.012,
              ),
            );
        });
      }
      block(ink, mid - 3.35, 0.07, wall + 0.06, 4.8, 0.15, 0.2, 0.03);
      block(ink, mid + 3.35, 0.07, wall + 0.06, 4.8, 0.15, 0.2, 0.03);
      for (const s of sides) {
        block(brass, mid + s * 3.42, 0.785, wall + 0.05, 4.68, 0.055, 0.16, 0.02);
        block(lit(azure, 0.9), mid + s * 3.42, 0.835, wall + 0.03, 4.68, 0.05, 0.12, 0.02);
      }
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 40; i++) {
          const x = -0.6 + (i + (j % 2) * 0.5) * 0.29,
            y = 1.06 + j * 0.25,
            d = abs(x - mid);
          if (
            x > 10.6 ||
            [0.5, 2.5, 7.5, 9.5].some((p) => abs(p - x) < 0.28) ||
            panes.some((p) => abs(p - x) < 0.72)
          )
            continue;
          if (
            hypot(d, max(0, y - archY)) < 1.22 ||
            (y > 2.45 && d < 1.45) ||
            (abs(d - 1.72) < 0.2 && y < 2.05)
          )
            continue;
          at(x, y, wall - 0.005, () =>
            cast(
              j % 2 ? cyan : azure,
              [
                [-0.04, 0],
                [0, -0.066],
                [0.04, 0],
                [0, 0.066],
              ],
              0.022,
              0.007,
            ),
          );
        }
      // The deep reveals behind the arch keep the opening dark.
      for (const s of sides) block(ink, mid + s * (archR + 0.1), 1, wall - 0.95, 0.2, 2.2, 1.15, 0.02);
      block(ink, mid, 2.2, wall - 0.95, 1.7, 0.22, 1.15, 0.02);
      block(night, mid, -0.08, wall - 0.85, 1.6, 0.16, 1.35, 0.02);
    },
    (c, x, y, z, nx, ny, nz) =>
      nz > 0.4 ? c.clone().multiplyScalar(0.86 + 0.2 * smooth(y, 0, 3) + 0.05 * grain(x * 2, y * 2)) : c,
  );
  part(
    "North wall • pilasters, cornice and voussoirs",
    flat,
    () => {
      // Same four columns and coral studs as the original wall tiles.
      for (const x of [0.5, 2.5, 7.5, 9.5]) {
        block(ink, x, 0.16, wall + 0.16, 0.62, 0.34, 0.42, 0.05);
        block(brass, x, 0.36, wall + 0.16, 0.56, 0.07, 0.38, 0.025);
        turn(
          x,
          0.39,
          wall + 0.13,
          [
            [0, 0.225, sapphire, 0.16],
            [1.3, 0.215, mix(ivory, ice, 0.5), 0.16],
            [2.35, 0.2, ivory, 0.16],
          ],
          20,
          10,
        );
        for (const [i, y] of [0.95, 1.68, 2.41].entries()) {
          turn(
            x,
            y - 0.1,
            wall + 0.13,
            [
              [0, 0.22, bronze],
              [0.03, 0.27, gold],
              [0.17, 0.27, brass],
              [0.2, 0.22, gilt],
            ],
            18,
          );
          at(
            x,
            y,
            wall + 0.38,
            () =>
              turn(
                0,
                0,
                0,
                [
                  [0, 0.105, gold],
                  [0.03, 0.1, ember],
                  [0.06, 0.085, coral],
                  [0.09, 0.045, apricot],
                  [0.1, 0.01, gilt],
                ],
                14,
              ),
            { pitch: half },
          );
        }
        turn(
          x,
          2.72,
          wall + 0.13,
          [
            [0, 0.21, bronze],
            [0.05, 0.27, gold],
            [0.12, 0.23, brass],
            [0.2, 0.36, gilt],
            [0.25, 0.36, gold],
          ],
          18,
        );
        block(night, x, 3.04, wall + 0.13, 0.74, 0.15, 0.6, 0.04);
      }
      for (const [c, y, h, d] of [
        [ink, 3.17, 0.13, 0.36],
        [coral, 3.265, 0.075, 0.44],
        [gilt, 3.325, 0.05, 0.5],
        [night, 3.42, 0.15, 0.42],
        [sapphire, 3.55, 0.13, 0.56],
        [gold, 3.635, 0.045, 0.6],
      ]) {
        const e = d * 0.36;
        block(c, mid, y, wall - 0.55 + e / 2, 11.9, h, 1.1 + e, 0.025);
        for (const x of [0.5, 2.5, 7.5, 9.5])
          block(c, x, y + 0.004, wall + 0.1 + d * 0.3, 0.7 + d * 0.22, h, 0.5 + d * 0.45, 0.025);
      }
      // Enamel tiles roof the cut wall.
      for (let i = 0; i < 24; i++)
        for (let j = 0; j < 3; j++) {
          const x = mid + (i - 11.5) * 0.488;
          block(
            mix(j % 2 ? sapphire : azure, indigo, 0.22 + 0.22 * sin(i * 3 + j)),
            x,
            3.7 - j * 0.035,
            wall - 0.03 - j * 0.47,
            0.465,
            0.1,
            0.46,
            0.04,
          );
        }
      // Radiating blue stones, pale key and a gilt hood.
      at(mid, 0, wall - 0.06, () => {
        // Hammered scales follow the arch, then fall straight down the
        // jambs. The recessed perimeter seats inside each blue block.
        function scale(x, y, roll, width, patina) {
          at(
            x,
            y,
            0.21,
            () => {
              const rim = [
                [0, -0.158],
                [width, -0.04],
                [0.84 * width, 0.094],
                [0, 0.143],
                [-0.84 * width, 0.094],
                [-width, -0.04],
              ];
              const enamel = mix(0x124a45, 0x2590a0, patina);
              const edge = (p, k, z, c) => [k * p[0], k * p[1], z, new T.Color(c)];
              for (let i = 0; i < rim.length; i++) {
                const a = rim[i],
                  b = rim[(i + 1) % rim.length];
                const A = edge(a, 0.77, 0.047, i < 3 ? brass : gold);
                const B = edge(b, 0.77, 0.047, i < 3 ? gold : gilt);
                const C = edge(a, 1, 0, bronze),
                  D = edge(b, 1, 0, bronze);
                const points = [
                  C,
                  D,
                  B,
                  C,
                  B,
                  A,
                  edge(a, 0.77, 0.047, enamel),
                  edge(b, 0.77, 0.047, enamel),
                  [0, -0.035, 0.095, mix(enamel, 0x92f3ce, i < 3 ? 0.16 : 0.68)],
                ];
                emit(
                  points.flatMap((p) => p.slice(0, 3)),
                  points.map((p) => p[3]),
                  { hint: [0, 0, 1] },
                );
              }
            },
            { roll },
          );
        }
        const n = 9;
        for (let i = 0; i < n; i++) {
          const a = (PI * i) / n + 0.016,
            b = (PI * (i + 1)) / n - 0.016,
            key = i === 4,
            r = key ? 1.13 : 1.04;
          const angle = (a + b) / 2;
          if (!key) scale(0.845 * cos(angle), archY + 0.845 * sin(angle), angle - half, 0.114, sin(angle));
          cast(
            key ? ice : mix(indigo, 0x135a72, sin(angle)),
            [
              [archR, a],
              [r, a],
              [r, (a + b) / 2],
              [r, b],
              [archR, b],
              [archR, (a + b) / 2],
            ].map(([q, t]) => [q * cos(t), archY + q * sin(t)]),
            key ? 0.33 : 0.25,
            0.025,
          );
        }
        for (const s of sides)
          for (let i = 0; i < 4; i++)
            at(s * (archR + 0.2), 0.18 + i * 0.355, 0, () =>
              cast(
                mix(indigo, sapphire, 0.8 - i * 0.2),
                [
                  [-0.2, -0.165],
                  [0.2, -0.165],
                  [0.2, 0.165],
                  [-0.2, 0.165],
                ],
                0.25,
                0.025,
              ),
            );
        for (const s of sides)
          for (let i = 0; i < 4; i++)
            scale(s * (archR + 0.2), 0.18 + i * 0.355, 0, 0.082 + 0.018 * i, 0.12 + 0.2 * i);
        cast(gold, [...doorway(1.13), ...doorway(1.045).reverse()], 0.3, 0.025);
        cast(gilt, [...doorway(archR + 0.02), ...doorway(archR - 0.045).reverse()], 0.28, 0.018);
      });
      for (const x of panes)
        at(x, 0, wall - 0.04, () => {
          cast(
            gold,
            [...pane(0.6, 0.8, 1.95, 0.86), ...pane(0.505, 0.87, 1.95, 0.725).reverse()],
            0.16,
            0.025,
          );
          cast(
            bronze,
            [...pane(0.655, 0.78, 1.95, 0.95), ...pane(0.6, 0.8, 1.95, 0.86).reverse()],
            0.1,
            0.02,
          );
          block(brass, 0, 0.8, 0.14, 1.42, 0.09, 0.28, 0.03);
          // Mullions repeat the tracery of the ice screens.
          cast(
            gilt,
            [
              [-0.02, 0.86],
              [0.02, 0.86],
              [0.02, 1.95],
              [-0.02, 1.95],
            ],
            0.1,
            0.01,
          );
          for (const y of [1.3, 1.95])
            cast(
              gilt,
              [
                [-0.52, y - 0.016],
                [0.52, y - 0.016],
                [0.52, y + 0.016],
                [-0.52, y + 0.016],
              ],
              0.09,
              0.008,
            );
          wire(
            gilt,
            Array.from({ length: 19 }, (_, i) => [
              0.21 * cos((i * tau) / 18),
              2.26 + 0.21 * sin((i * tau) / 18),
              0.06,
            ]),
            0.024,
            { n: 5, steps: 1 },
          );
        });
    },
    undefined,
  );

  part("Aurora windows and doorway glow", bright, () => {
    for (const cx of panes)
      sheet(
        22,
        36,
        (u, t) => {
          const X = (u - 0.5) * 1.1,
            Y = lerp(0.84, 2.72, t),
            q = X + cx;
          let c = mix(0x3d4fb0, 0x101c55, smooth(Y, 1.4, 2.7));
          const band = Y - 2.02 - 0.2 * sin(4.2 * q + 0.6) - 0.07 * sin(9 * q);
          c = mix(c, lit(0x4cf5c8, 1.25), 0.9 * exp(-band * band * (band < 0 ? 60 : 9)));
          c = mix(c, lit(0xc77dff, 1.1), 0.5 * exp(-((band - 0.42) ** 2) * 18));
          return [q, Y, wall - 0.27, c];
        },
        { hint: [0, 0, 1] },
      );
    // Faceted ranges are cut as separate silhouettes in front of the sky.
    for (const [k, cx] of panes.entries())
      for (const [layer, top, peaks] of [
        [
          0,
          0x6b93e0,
          [
            [-0.6, 1.32],
            [-0.36, 1.74],
            [-0.17, 1.5],
            [0.1, 1.98],
            [0.31, 1.58],
            [0.47, 1.72],
            [0.6, 1.4],
          ],
        ],
        [
          1,
          0x3a6cc4,
          [
            [-0.6, 1.42],
            [-0.43, 1.5],
            [-0.2, 1.2],
            [0.04, 1.36],
            [0.26, 1.14],
            [0.46, 1.44],
            [0.6, 1.3],
          ],
        ],
      ]) {
        const z = wall - 0.262 + layer * 0.008,
          line = k ? peaks.map(([x, y]) => [-x, y]).reverse() : peaks;
        const tri = (c, ...q) =>
          emit(
            q.flatMap(([x, y]) => [cx + x, y, z]),
            q.map((_, n) => new T.Color(Array.isArray(c) ? c[n] : c)),
            { hint: [0, 0, 1] },
          );
        for (let n = 1; n < line.length; n++) {
          const [a, b] = [line[n - 1], line[n]],
            sun = b[1] < a[1],
            hi = sun ? 0xc4ecff : top,
            lo = layer ? 0x5ba4dd : 0x8abdf0;
          tri([hi, hi, lo], a, b, [a[0], 0.82]);
          tri([hi, lo, lo], b, [b[0], 0.82], [a[0], 0.82]);
        }
        for (let n = 1; n < line.length - 1; n++) {
          const [a, b, c] = [line[n - 1], line[n], line[n + 1]];
          if (b[1] < a[1] || b[1] < c[1]) continue;
          const on = (q, f) => [lerp(b[0], q[0], f), lerp(b[1], q[1], f)],
            foot = [b[0] + 0.015, b[1] - 0.15];
          at(0, 0, 0.003, () => {
            tri(0xb9d8ff, b, on(a, 0.42), foot);
            tri(rime, b, foot, on(c, 0.5));
          });
        }
      }
    for (const cx of panes)
      for (let i = 0; i < 9; i++) {
        const x = cx + range(-0.42, 0.42),
          y = range(2.05, 2.5),
          r = range(0.009, 0.018);
        emit(
          [
            x - r,
            y,
            wall - 0.25,
            x,
            y - r,
            wall - 0.25,
            x + r,
            y,
            wall - 0.25,
            x - r,
            y,
            wall - 0.25,
            x + r,
            y,
            wall - 0.25,
            x,
            y + r,
            wall - 0.25,
          ],
          Array(6).fill(lamp),
          { hint: [0, 0, 1] },
        );
      }
    // Drake's hall lies ahead. Its amber light runs down the passage and
    // picks the runner's border out of the dark.
    const heat = lit(0xffa64f, 1.35);
    sheet(
      14,
      20,
      (u, t) => {
        const X = (u - 0.5) * 1.4,
          Y = 2.1 * t;
        return [mid + X, Y, wall - 1.3, mix(0x171a40, heat, exp(-(X * X * 7 + Y * Y * 0.9)))];
      },
      { hint: [0, 0, 1] },
    );
    sheet(
      40,
      24,
      (u, t) => {
        const X = (u - 0.5) * 1.4,
          z = lerp(wall - 1.3, start, t),
          d = abs(X);
        const slab = abs(((z * 2 + 40) % 1) - 0.5) > 0.45 ? 0.6 : 1;
        let c =
          d > 0.62
            ? mix(night, indigo, 0.5)
            : d > 0.585
              ? new T.Color(gilt)
              : mix(bronze, brass, 0.35 + 0.5 * exp(-X * X * 6));
        c = lit(c, slab * (0.34 + 0.5 * smooth(t, 0.55, 1) + 0.9 * exp(-t * 4.5) * exp(-X * X * 4)));
        return [mid + X, 0.014, z, c];
      },
      { hint: [0, 1, 0] },
    );
    for (let i = 0; i < 4; i++) {
      const z = wall - 0.98 + i * 0.27,
        k = [1.2, 0.85, 0.72, 0.8][i];
      inlay(lit(i % 2 ? gilt : coral, k), 0.024, [
        [mid - 0.3, z + 0.06],
        [mid, z - 0.09],
        [mid + 0.3, z + 0.06],
        [mid + 0.3, z + 0.12],
        [mid, z - 0.03],
        [mid - 0.3, z + 0.12],
      ]);
    }
  });
  // Pinnacles break the skyline above the cut wall. A gilt fan marks the
  // axis, and the glacier behind it carries the hall into open ice.
  part("Skyline • glacier pinnacles", gloss, () => {
    for (const s of sides)
      for (let i = 0; i < 11; i++) {
        const d = 1.35 + i * 0.43,
          h = (0.62 + 0.75 * abs(sin(i * 1.9 + 0.6)) + 0.5 * exp(-((d - 3) ** 2) * 0.9)) * range(0.9, 1.1);
        crystal(mid + s * d, 3.5, 0.72 + 0.25 * sin(i * 2.7), 0.16 + 0.13 * h, h + 0.35, {
          lean: -s * (0.05 + 0.018 * i),
          turn: i * 1.3,
          body: i % 4 === 2 ? lilac : i % 2 ? cyan : ice,
          foot: indigo,
        });
        if (i % 2)
          crystal(mid + s * (d + 0.16), 3.6, 1.12, 0.1, 0.5 + 0.2 * sin(i), {
            lean: -s * 0.3,
            turn: i,
            body: ice,
            foot: azure,
          });
      }
    crystal(mid, 4.0, 1.2, 0.27, 1.35, { body: cyan, tip: glow, foot: sapphire });
  });
  part("Skyline • snow on the ridge", flat, () => {
    // One drift lies along the ridge, with a scalloped, rolled front edge.
    sheet(
      150,
      8,
      (u, t) => {
        const x = lerp(-0.95, 10.95, u),
          edge = 0.42 + 0.26 * sin(2.1 * x) + 0.15 * sin(5.3 * x + 1) + 0.06 * sin(11 * x);
        const depth = max(0.06, edge * smooth(abs(x - mid), 0.9, 1.7) + 0.06);
        const z = 1 + depth * 1.25 * t,
          y = 3.72 + (0.16 + 0.06 * sin(3 * x)) * Math.sqrt(max(0, 1 - t ** 3)) + 0.06 * (1 - t);
        return [x, y, z, mix(rime, 0xb4d9f7, 0.5 * t * t)];
      },
      { hint: [0, 1, 0.3], crease: 80 },
    );
  });
  part(
    "Skyline • gilt fan",
    flat,
    () =>
      at(mid, 3.72, 1.62, () => {
        block(night, 0, 0.06, -0.1, 2.5, 0.16, 0.5, 0.04);
        block(gold, 0, 0.15, -0.1, 2.3, 0.06, 0.42, 0.02);
        for (let i = 0; i < 9; i++) {
          const a = (i - 4) * 0.33,
            l = 1.22 - 0.055 * abs(i - 4) ** 1.7;
          at(
            0.55 * sin(a) * 0.5,
            0.14,
            -0.12,
            () => {
              cast(
                metal(i % 2 ? gold : bronze),
                [
                  [-0.05, 0],
                  [-0.13, l * 0.62],
                  [-0.085, l * 0.86],
                  [0, l],
                  [0.085, l * 0.86],
                  [0.13, l * 0.62],
                  [0.05, 0],
                ],
                0.09,
                0.025,
              );
              at(0, l * 0.7, 0.09, () =>
                cast(
                  i % 2 ? coral : azure,
                  [
                    [-0.055, 0],
                    [0, -0.15],
                    [0.055, 0],
                    [0, 0.1],
                  ],
                  0.05,
                  0.016,
                ),
              );
            },
            { roll: -a },
          );
        }
        turn(
          0,
          0.1,
          0.06,
          [
            [0, 0.3, bronze],
            [0.06, 0.33, gold],
            [0.14, 0.26, gilt],
            [0.18, 0.16, brass],
          ],
          20,
        );
      }),
    undefined,
  );
  // A gilt dragon spreads over the keystone, with a single blue heart.
  part("Drake's crest", flat, () =>
    at(mid, 2.71, wall + 0.1, () => {
      for (const s of sides) {
        const w = (q) => q.map(([x, y]) => [s * x, y]);
        // Swept tips frame the crest like the prows in the hall beyond.
        cast(
          metal(gold),
          w([
            [0.73, 0.26],
            [1.09, 0.39],
            [1.45, 0.29],
            [1.74, 0.41],
            [1.53, 0.14],
            [1.22, 0.07],
            [0.86, 0.04],
          ]),
          0.055,
          0.012,
        );
        cast(
          metal(0x1f7d60),
          w([
            [1.13, 0.32],
            [1.47, 0.25],
            [1.62, 0.32],
            [1.48, 0.17],
            [1.22, 0.13],
          ]),
          0.066,
          0.008,
        );
        cast(
          metal(bronze),
          w([
            [0.1, -0.1],
            [0.32, 0.16],
            [0.98, 0.4],
            [1.3, 0.3],
            [1.14, 0.1],
            [1.2, -0.06],
            [0.95, -0.02],
            [0.86, -0.2],
            [0.66, -0.09],
            [0.5, -0.24],
            [0.36, -0.13],
          ]),
          0.07,
          0.02,
        );
        for (const [x, y, k] of [
          [1.24, 0.29, 1],
          [1.12, -0.02, 0.85],
          [0.82, -0.15, 0.75],
          [0.48, -0.19, 0.62],
        ])
          wire(
            metal(gold),
            [
              [s * 0.12, -0.02, 0.1],
              [s * lerp(0.12, x, 0.5), lerp(0, y, 0.4) + 0.14 * k, 0.13],
              [s * x, y, 0.08],
            ],
            0.042 * (0.6 + k * 0.4),
            { steps: 5, ends: (t) => 1.2 - 0.85 * t },
          );
        cast(
          metal(coral),
          w([
            [0.24, -0.03],
            [0.42, 0.13],
            [0.82, 0.23],
            [0.66, -0.03],
            [0.44, -0.12],
          ]),
          0.095,
          0.015,
        );
        wire(
          gilt,
          [
            [s * 0.05, 0.23, 0.15],
            [s * 0.13, 0.35, 0.16],
            [s * 0.24, 0.4, 0.12],
          ],
          0.04,
          { ends: (t) => 1.1 - 0.85 * t },
        );
      }
      // Body and head: breastplate, brow and tapered muzzle.
      turn(
        0,
        -0.27,
        0.1,
        [
          [0, 0.02, bronze],
          [0.12, 0.13, gold],
          [0.27, 0.17, gold],
          [0.38, 0.1, brass],
        ],
        12,
      );
      cast(
        gold,
        [
          [-0.13, 0.14],
          [-0.15, 0.28],
          [-0.06, 0.34],
          [0, 0.31],
          [0.06, 0.34],
          [0.15, 0.28],
          [0.13, 0.14],
          [0.05, 0.03],
          [-0.05, 0.03],
        ],
        0.25,
        0.04,
      );
      for (const s of sides)
        at(s * 0.073, 0.225, 0.25, () =>
          cast(
            lamp,
            [
              [-0.035, 0],
              [0, -0.017],
              [0.035, 0.012],
              [0, 0.022],
            ],
            0.02,
            0.003,
          ),
        );
    }),
  );
  part("Drake's crest • heart", gloss, () =>
    at(mid, 2.55, wall + 0.33, () =>
      crystal(0, -0.13, 0, 0.1, 0.26, { body: cyan, foot: sapphire, tip: glow }),
    ),
  );
  part("Cornice icicles", gloss, () => {
    for (let i = 0; i < 62; i++) {
      const x = -0.8 + i * 0.188 + range(-0.05, 0.05),
        d = abs(x - mid);
      if (d < 1.55) continue;
      const h = range(0.07, 0.22) + 0.26 * exp(-((sin(x * 2.2) - 1) ** 2) * 5) * smooth(d, 1.4, 4);
      turn(
        x,
        3.12 - h,
        wall + 0.1,
        [
          [0, 0.005, rime],
          [h * 0.55, 0.026, ice],
          [h, 0.054, ice],
        ],
        5,
      );
    }
  });
  part("Sconces", flat, () => {
    for (const s of sides) {
      const x = mid + s * 1.72;
      at(x, 1.34, wall, () =>
        cast(
          gold,
          [
            [-0.12, 0],
            [-0.07, 0.28],
            [0, 0.4],
            [0.07, 0.28],
            [0.12, 0],
            [0, -0.3],
          ],
          0.06,
          0.02,
        ),
      );
      wire(
        gold,
        [
          [x, 1.2, wall + 0.04],
          [x, 1.1, wall + 0.14],
          [x, 1.25, wall + 0.2],
        ],
        0.04,
      );
      light(x, 1.24, wall + 0.2, 0.52);
    }
  });

  // ---- South landing. The stair descends to Glacia behind the exit row.
  const nose = end + 1.02;
  part("South stair", flat, () => {
    for (let i = 0; i < 6; i++) {
      const y = -0.17 * (i + 1),
        z = nose + 0.17 + i * 0.34;
      block(mix(ivory, 0xb5d3ef, 0.3 + 0.1 * i), mid, y - 0.09, z, 3.3 + 0.06 * i, 0.18, 0.36, 0.035, lilac);
      block((x, a, c) => lit(brass, polish(x, c)), mid, y + 0.004, z, 1.8, 0.02, 0.345, 0.008);
      for (const s of sides) {
        const x = mid + s * 0.735;
        inlay(night, y + 0.019, [
          [x - 0.125, z - 0.165],
          [x + 0.125, z - 0.165],
          [x + 0.125, z + 0.165],
          [x - 0.125, z + 0.165],
        ]);
        inlay(i % 2 ? gold : gilt, y + 0.025, [
          [x - 0.11, z + 0.05],
          [x, z - 0.07],
          [x + 0.11, z + 0.05],
          [x + 0.11, z + 0.14],
          [x, z + 0.02],
          [x - 0.11, z + 0.14],
        ]);
      }
      block(lit(indigo, 0.8 - 0.06 * i), mid, (y - 0.18 + lake) / 2, z, 3.2, y - 0.18 - lake, 0.34, 0.02);
      for (const s of sides) {
        block(sapphire, mid + s * 1.9, y + 0.06, z, 0.46, 0.5, 0.37, 0.04, night);
        block(coral, mid + s * 1.9, y + 0.34, z, 0.4, 0.1, 0.36, 0.035, ember);
      }
    }
    for (const s of sides) block(night, mid + s * 1.9, -1.65, nose + 1, 0.44, 1.7, 2.04, 0.02);
    // The stair foot is dressed as a plinth above the ice.
    const f = nose + 2.06;
    for (const [c, y, h, d] of [
      [brass, -1.24, 0.07, 0.12],
      [ink, -1.33, 0.1, 0.09],
      [coral, -1.42, 0.06, 0.11],
      [ink, -2.4, 0.3, 0.22],
      [brass, -2.21, 0.06, 0.18],
    ])
      block(c, mid, y, f, 4.3, h, d, 0.02);
    for (let i = -2; i <= 2; i++)
      at(mid + i * 0.82, -1.83, f, () => {
        cast(
          sapphire,
          [
            [-0.36, -0.33],
            [0.36, -0.33],
            [0.36, 0.31],
            [-0.36, 0.31],
          ],
          0.06,
          0.02,
        );
        cast(
          i % 2 ? gold : azure,
          [
            [-0.2, 0],
            [0, -0.25],
            [0.2, 0],
            [0, 0.25],
          ],
          0.12,
          0.03,
        );
        at(0, 0, 0.12, () =>
          cast(
            i % 2 ? coral : rime,
            [
              [-0.09, 0],
              [0, -0.12],
              [0.09, 0],
              [0, 0.12],
            ],
            0.04,
            0.015,
          ),
        );
      });
  });
  // Rounded lumps of snow settle on the capitals and stair cheeks.
  part("Settled snow", flat, () => {
    const lump = (x, y, z, r, h) =>
      turn(
        x,
        y,
        z,
        [
          [0, r, 0xb9dcf6],
          [h * 0.55, r * 0.93, 0xdaf1fd],
          [h * 0.88, r * 0.6, rime],
          [h, r * 0.12, rime],
        ],
        11,
      );
    for (const s of sides) {
      for (let i = 0; i < 6; i++)
        for (let k = 0; k < 2; k++)
          lump(
            mid + s * (1.84 + 0.1 * k) + range(-0.04, 0.04),
            -0.17 * (i + 1) + 0.38,
            nose + 0.1 + i * 0.34 + k * 0.13,
            range(0.08, 0.15),
            range(0.05, 0.1),
          );
      for (const [i, z] of bays.entries())
        for (const d of [inner, outer])
          for (let k = 0; k < 2; k++) {
            const a = range(0, tau);
            lump(
              mid + s * d + 0.2 * cos(a),
              spring + 0.04,
              z + 0.2 * sin(a),
              range(0.09, 0.12) + 0.025 * i,
              range(0.035, 0.055),
            );
          }
    }
  });

  part("Clasped light", bright, () => {
    for (const [x, y, z, size] of lights)
      crystal(x, y - 0.3 * size, z, 0.2 * size, 0.66 * size, {
        foot: lit(cyan, 1.1),
        body: glow,
        tip: lamp,
        turn: z * 3 + x,
      });
  });
}
