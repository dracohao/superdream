// Seafloor Cavern, the chamber above the stolen submarine.
export const name = "Seafloor Cavern · Entrance";
export const indoor = true;
// LOCALID_SEAFLOOR_CAVERN_ENTRANCE_GRUNT. The field owns gfx 117 and the hide flag.
export const actors = { 1: 3 };

export default function entrance({ T, root, map, random }) {
  const { sin, cos, PI, hypot, abs, floor, ceil, round, min, max, exp, sqrt } = Math;
  const tau = 2 * PI,
    smooth = T.MathUtils.smoothstep;
  const sat = (x) => min(1, max(0, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const range = (a, b) => lerp(a, b, random());
  const pick = (list) => list[floor(random() * list.length)];
  const sq = (x) => x * x;
  const bell = (x) => exp(-x * x);
  const angle = () => random() * tau;
  const hues = new Map();
  function color(c) {
    if (c.isColor) return c;
    if (!hues.has(c)) hues.set(c, new T.Color(c));
    return hues.get(c);
  }
  const mix = (a, b, t) => color(a).clone().lerp(color(b), sat(t));
  const light = (a, k) => color(a).clone().multiplyScalar(k);
  const shine = (c, a, k) => c.add(light(a, k));
  const ink = 0x12132e,
    plum = 0x482945,
    basalt = 0x293559,
    jade = 0x117983;
  const mint = 0x62ffda,
    pearl = 0xffefbb,
    ivory = 0xbeffff;
  const fire = light(0xff5a13, 2.25),
    gold = light(0xffc34c, 2.39);
  const gate = map.warps.find((w) => w.to === "24.28");
  const dive = map.warps.find((w) => w.to === "0.53");

  // Keep whole formations together in the compiler's five-tile culling cells.
  // Ground receives foot contacts. Cool surface vertices in pass 0 take Surf wakes.
  const bins = new Map();
  let g;
  function at(x, z, pass = 0) {
    const k = floor((x + 0.5) / 5) + 64 * floor((z + 0.5) / 5) + 4096 * pass;
    if (!bins.has(k)) bins.set(k, { p: [], c: [], i: [], pass });
    g = bins.get(k);
  }
  const count = () => g.p.length / 3;
  function v(x, y, z, c, k = 1) {
    const t = color(c);
    // Preserve hue at the high end of the archive's sqrt colour encoding.
    k = min(k, 2.53 / max(t.r, t.g, t.b));
    g.c.push(t.r * k, t.g * k, t.b * k);
    return g.p.push(x, y, z) / 3 - 1;
  }
  const tri = (a, b, c) => g.i.push(a, b, c);
  const quad = (a, b, c, d) => g.i.push(a, b, c, a, c, d);
  function join(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad(a + i, b + i, b + j, a + j);
    }
  }
  function cap(a, n, center, bottom = false) {
    for (let i = 0; i < n; i++) {
      const j = a + ((i + 1) % n);
      if (bottom) tri(a + i, j, center);
      else tri(a + i, center, j);
    }
  }

  // Striated nodules, worn chips and nacre. A tilted crown catches the key.
  function stone(x, y, z, w, h, d, low, high, n = 7, turn = angle(), reef = false) {
    const a = count(),
      phase = angle(),
      tilt = range(-0.24, 0.24);
    const cs = cos(turn),
      sn = sin(turn);
    for (const [dy, size, t] of [
      [-0.26, 0.76, 0],
      [0.32, 1, 0.29],
      [0.84, 0.68, 0.88],
    ]) {
      const b = count();
      for (let i = 0; i < n; i++) {
        const r = (i * tau) / n,
          l = size * (1 + 0.12 * sin(3 * r + phase) + range(-0.07, 0.07));
        const u = w * l * cos(r),
          f = d * l * sin(r);
        const tint = mix(low, high, t + 0.11 * cos(2 * r + phase));
        // On the two outer courses, plane off a facet facing the pool.
        // Keep the foot and the planted inner ledges in their original beds.
        const cut = reef && dy > 0.8 ? sq(0.5 - 0.5 * sin(r + turn + 0.66 * cos(x))) : 0;
        const chalk = cut * (0.24 + 0.21 * cos(2 * x + 0.8 * z));
        if (cut) tint.lerp(color(0xb4d7df), chalk);
        v(
          x + u * cs - f * sn,
          y + h * (dy + tilt * cos(r) * size - 0.21 * cut),
          z + u * sn + f * cs,
          tint,
          0.91 + 0.16 * sin(r + phase),
        );
      }
      if (b > a) join(b - n, b, n);
    }
    cap(a + 2 * n, n, v(x, y + h, z, high, 1.06));
  }

  // A tapered stroke laid along the surface. Use a tangent at the shared
  // knots so a turn doesn't expose a pair of crossing flat-ended quads.
  function stroke(points) {
    for (let i = 0; i < points.length; i++) {
      const [x, y, z, w, c] = points[i];
      const a = points[max(0, i - 1)],
        b = points[min(points.length - 1, i + 1)];
      const dx = b[0] - a[0],
        dz = b[2] - a[2],
        s = max(0.0016, w) / hypot(dx, dz);
      const j = v(x - dz * s, y, z + dx * s, c);
      v(x + dz * s, y, z - dx * s, c);
      if (i) quad(j - 2, j, j + 1, j - 1);
    }
  }

  // Signed distance from the shore. Subdivide the exposed cell
  // edges as a single curve to round the outer elbows and the inside bays.
  const open = (x, z) => !map.solid(x, z);
  const wetTiles = new Set([0x1a4, 0x1be, 0x1a3, 0x1bf, 0x1bd, 0x1b7, 0x1b5, 0x170, 0x156, 0x294]);
  const wet = map.water ?? ((x, z) => wetTiles.has(map.tile(x, z)));
  function outline(inside) {
    const edges = new Map();
    const key = (x, z) => x + z * 64;
    for (let z = 0; z < map.height; z++)
      for (let x = 0; x < map.width; x++) {
        if (!inside(x, z)) continue;
        for (const [dx, dz] of [
          [0, -1],
          [1, 0],
          [0, 1],
          [-1, 0],
        ]) {
          if (inside(x + dx, z + dz)) continue;
          const a = x + (dx + dz) * 0.5,
            b = z + (dz - dx) * 0.5;
          edges.set(key(a, b), [a - dz, b + dx]);
        }
      }
    const first = edges.values().next().value;
    const curve = [];
    let p = first;
    do {
      const q = edges.get(key(...p));
      curve.push(new T.Vector3((p[0] + q[0]) * 0.5, 0, (p[1] + q[1]) * 0.5));
      p = q;
    } while (p !== first);
    const loop = new T.CatmullRomCurve3(curve, true);
    loop.arcLengthDivisions = curve.length * 12;
    return loop;
  }
  // The north room is a tunnel, so its threshold cuts through the wall.
  const wall = outline((x, z) => open(x, z) && z > gate.z);
  const pool = outline(wet);
  function distances(loop) {
    const line = loop.getSpacedPoints(round(loop.getLength() * 5));
    const edges = line.slice(1).map(({ x, z }, i) => {
      const a = line[i],
        dx = x - a.x,
        dz = z - a.z;
      return [a.x, a.z, dx, dz, 1 / (dx * dx + dz * dz)];
    });
    return (x, z) => {
      let inside = false,
        d = 9;
      for (const [a, b, dx, dz, inv] of edges) {
        const u = x - a,
          f = z - b;
        if (f > 0 !== f > dz && u < (dx * f) / dz) inside = !inside;
        if (abs(u) > 3.3 || abs(f) > 3.3) continue;
        const t = sat((u * dx + f * dz) * inv);
        d = min(d, sq(u - dx * t) + sq(f - dz * t));
      }
      return (inside ? 1 : -1) * sqrt(d);
    };
  }
  const bank = distances(pool),
    rim = distances(wall);
  const openGate = (x, z) => z < 2.5 && abs(x - gate.x) < 1;

  // Two wave trains shear the reflected network of light. Distance between
  // the two nearest wave foci gives thin ridges that branch at the cusps.
  const noise = Array.from({ length: 1024 }, random);
  function caustic(a, b) {
    const u = a + 0.105 * sin(5 * b + 1.4 * a) + 0.067 * cos(8 * a + 3 * b);
    const w = b + 0.126 * cos(a * 4 - b * 1.6) + 0.044 * sin(b * 7 + a * 2);
    let first = 4,
      second = 4;
    for (let i = floor(u) - 1; i <= floor(u) + 1; i++)
      for (let j = floor(w) - 1; j <= floor(w) + 1; j++) {
        const k = i + j * 79;
        const d =
          sq(i + 0.13 + 0.74 * noise[k & 1023] - u) + sq(j + 0.13 + 0.74 * noise[(k + 137) & 1023] - w);
        if (d < first) {
          second = first;
          first = d;
        } else second = min(second, d);
      }
    return bell((second - first) * 8);
  }
  const hot = (x, z) => bell((x - gate.x) * 0.26) * bell((z - gate.z) * 0.39);
  const lane = (z) => gate.x + 0.38 * sin(z * 1.05 - 0.8) * smooth(z, 1, 4);
  // A break above the west bank splits the light into a broad window
  // and a thin companion. Continue both across the wet line.
  function windowLight(x, z) {
    const u = x - dive.x + 0.54 * (z - dive.z) + 0.09 * sin(2 * z + x);
    return (
      bell((z - 13.6) / 3.36) *
      (0.72 * bell((u + 1.79) / 0.86) + 0.41 * bell((u + 3.02) / 0.19) + 0.22 * bell((u - 1.53) / 0.38))
    );
  }
  function sand(x, z, edge, s) {
    const swirl = sin(2.2 * x + 3.3 * z + 0.9 * cos(x * 3)) + 0.52 * sin(3.3 * x - 5.5 * z);
    const stripe = cos(z * 10 + x * 4 + sin(4 * x + z) + 1.4 * swirl);
    const wear = bell((x - lane(z)) * 0.78);
    const warm = hot(x, z);
    const tide = smooth(s + 0.1 * swirl, -3.07, -0.34);
    const c = mix(0x9e6358, 0xe6a96e, 0.49 + 0.15 * swirl + 0.14 * stripe + range(-0.12, 0.12));
    c.lerp(color(0xffcf83), 0.67 * wear + 0.23 * smooth(z, 3, 8));
    c.lerp(color(0x764757), 0.72 * (1 - smooth(edge, 0, 2.2)));
    c.lerp(color(0x509da0), tide * 0.79);
    c.lerp(color(0x1f8d94), 0.88 * smooth(s, -0.65, 0));
    c.multiplyScalar(0.5 + 0.5 * smooth(edge, -0.08, 0.65));
    const ray = 0.5 + 0.5 * sin(2.37 * x + 1.31 * z + 0.53 * swirl);
    shine(c, 0x40eed8, (0.4 + 0.6 * ray) * tide * (0.21 + 0.34 * caustic(x * 1.3, z * 1.72)));
    shine(c, 0xa9ffff, windowLight(x, z) * tide * 0.54);
    shine(c, 0xff8331, warm * (0.34 + 0.65 * wear));
    const coals = bell((abs(x - gate.x) - 1.5) * 1.52) * bell((z - 1.81) * 1.63);
    shine(c, 0xff4c13, coals * 1.53);
    if (openGate(x, z)) c.multiplyScalar(0.014 + 0.986 * smooth(z, 0.59, 2.33));
    return c;
  }
  const wave = (x, z) =>
    -0.028 + 0.0055 * sin(3 * x + z * 6.5) + 0.0035 * sin(z * 13 - 4 * x + 0.59 * sin(z + x));
  const well = (x, z) => hypot((x - dive.x + 0.5) / 2.1, (z - dive.z + 0.48) / 1.27);
  function blue(x, z, s, edge) {
    const r = well(x, z);
    const crest = 0.5 + 0.5 * sin(x * 1.24 + 4.91 * z + sin(x * 6 + z * 3));
    const beam = sq(0.53 + 0.47 * sin(x * 1.9 + 0.97 * z + 0.46 * cos(z * 2)));
    const foam = caustic(x * 1.21, z * 1.93);
    const ray = windowLight(x, z);
    const c = mix(0x113d79, 0x0bc5bd, 0.12 + 0.18 * crest + 0.13 * beam + 0.42 * bell((s - 0.6) * 1.1));
    shine(c, 0x70fcff, ray * (0.57 + 0.54 * foam));
    shine(c, 0x27fff3, (0.11 + beam * 0.26) * foam + 0.28 * bell(s * 2.38));
    c.lerp(color(0x213073), 0.65 * bell(edge * 1.28));
    // The 0x294 deep patch occupies x 8..11 on the last two Surf rows.
    const depth = r + 0.032 * sin(x * 9 + z * 5) + 0.029 * cos(z * 12 - x);
    const seam = 0.66 + 0.23 * crest + 0.11 * sin(x * 17 - z * 14);
    // A drowned shelf on the east wall of the well. The seam
    // turns into deep blue before reaching the central bubble plume.
    const east = smooth(x, dive.x - 1.63, dive.x + 1.12);
    const ledge = depth + 0.062 * sin(3 * x + z) + 0.039 * cos(4 * z);
    c.lerp(color(0x086b97), 0.69 * bell((depth - 1.28) * 3));
    shine(c, 0x53eddc, (0.09 + 0.39 * east) * bell((ledge - 1.22) * 8));
    c.lerp(color(0x152c79), 1 - smooth(depth, 0.78, 1.18));
    c.lerp(color(0x0b103c), 0.89 * (1 - smooth(depth, 0.19, 0.82)));
    shine(c, 0x248ece, (1 - east) * 0.37 * bell((ledge - 0.82) * 10));
    shine(c, 0x4bd7ff, seam * (0.49 * bell((depth - 1.13) * 15) + 0.09 * bell((depth - 0.68) * 18)));
    return c;
  }

  // Continuous tessellations under the ledges. Share indices inside a
  // culling cell, including the zigzag diagonals along the tidal apron.
  function bed(water) {
    const cuts = water ? 10 : 6;
    for (let cz = 0; cz < map.height; cz += 5)
      for (let cx = 0; cx < map.width; cx += 5) {
        at(cx, cz, water ? 0 : 6);
        const points = new Map();
        function knot(i, j) {
          const key = i + j * 512;
          if (points.has(key)) return points.get(key);
          const u = i / cuts - 0.5,
            f = j / cuts - 0.5;
          const x = u + (0.18 / cuts) * sin(3.9 * i + 7.6 * j),
            z = f + (0.2 / cuts) * sin(4.7 * j - 3.6 * i);
          const s = bank(x, z),
            edge = rim(x, z);
          const h = water ? wave(x, z) : -0.003 - 0.125 * smooth(s, -0.105, 0.19);
          const c = water ? blue(x, z, s, edge) : sand(x, z, edge, s);
          const k = v(x, h, z, c);
          points.set(key, k);
          return k;
        }
        for (let j = cz * cuts; j < (cz + 5) * cuts; j++)
          for (let i = cx * cuts; i < (cx + 5) * cuts; i++) {
            const x = (i + 0.5) / cuts - 0.5,
              z = (j + 0.5) / cuts - 0.5;
            if (
              water
                ? z < 10 || bank(x, z) < -0.36
                : (rim(x, z) < -0.43 && !openGate(x, z)) || bank(x, z) > 0.41
            )
              continue;
            const a = knot(i, j),
              b = knot(i, j + 1),
              c = knot(i + 1, j + 1),
              d = knot(i + 1, j);
            if ((i + j) % 2) quad(a, b, c, d);
            else quad(b, c, d, a);
          }
      }
  }
  bed(false);
  bed(true);

  // Clip two families of reflected wave fronts against the triangles of
  // the pillars. A stripe folds at the same edge as the stone below it.
  function reflect(first) {
    const end = g.i.length,
      p = g.p;
    for (let i = first; i < end; i += 3) {
      const ids = [g.i[i] * 3, g.i[i + 1] * 3, g.i[i + 2] * 3];
      const [a, b, c] = ids;
      const z = p[a + 2];
      if (
        z < 5.2 ||
        z > 15.28 ||
        min(p[a + 1], p[b + 1], p[c + 1]) > 2.1 ||
        max(p[a + 1], p[b + 1], p[c + 1]) < 0.24 ||
        rim(p[a], z) < -0.38
      )
        continue;
      const side = p[a] < gate.x ? 1 : -1;
      for (let j = 0; j < 4; j++) {
        const signed = ids.map((k) => {
          const u = p[k] * 1.1 + p[k + 2],
            y = p[k + 1];
          return y - 0.47 - 0.354 * j + 0.223 * sin(u * 4.31 + j * 2.42) + 0.109 * cos(7.24 * u + y * 3 + j);
        });
        const points = [];
        for (let k = 0; k < 3; k++) {
          const n = (k + 1) % 3;
          if (signed[k] > 0 === signed[n] > 0) continue;
          const t = signed[k] / (signed[k] - signed[n]);
          const [x, y, f] = [0, 1, 2].map((m) => lerp(p[ids[k] + m], p[ids[n] + m], t));
          const pulse = 0.51 + 0.46 * cos(x * 6.3 + f * 3.9 + j * 2.64);
          const w = 0.004 + 0.024 * pulse;
          const tint = mix(0x179bba, mint, pulse * (1 - 0.15 * j));
          points.push([x + side * 0.009, y, f + 0.003, w, tint]);
        }
        if (points.length === 2 && hypot(points[1][0] - points[0][0], points[1][2] - points[0][2]) > 0.012) {
          const start = count();
          for (const [x, y, z, w, tint] of points) {
            v(x, y - w, z, tint, 0.74);
            v(x, y + w, z, tint);
          }
          if ((points[1][2] - points[0][2]) * side > 0) quad(start, start + 1, start + 3, start + 2);
          else quad(start, start + 2, start + 3, start + 1);
        }
      }
    }
  }

  // At the cutaway the front parapet drops below the line of sight from
  // the last row. Across the head of the cave it opens into tall fluting.
  const height = (x, z) =>
    0.38 +
    (1 - smooth(z, 12.3, 15.96)) *
      (4.47 + 0.56 * sin(x * 1.4 + z * 1.17) + 0.32 * sin(x * 3.5 - z * 2.2) + 0.68 * cos(z * 0.48)) *
      (1 - 0.48 * smooth(x, 10.6, 15.1));
  function mineral(x, y, z, phase) {
    const t = smooth(z + 0.25 * sin(x * 3), 1.71, 7.32);
    const band = 0.5 + 0.5 * sin(y * 7 + 1.13 * x + 0.62 * z + 1.5 * sin(x * 1.19 + 1.26 * z));
    const c = mix(0x493050, 0x254462, t);
    c.lerp(color(0x19687a), t * (0.19 + 0.27 * band));
    c.multiplyScalar((0.67 + 0.29 * band + 0.19 * cos(phase * 3)) * (0.35 + 0.65 * smooth(y, -0.18, 0.47)));
    const u = z + 0.73 * x;
    const refraction = caustic(u * 1.12 + 0.05 * y, y * 2.12 + sin(u * 2) * 0.28);
    const reflected = (0.5 + 0.42 * sq(cos(u * 1.25 + 0.3 * y))) * bell((y - 0.75) * 0.85);
    shine(c, 0x28eada, t * reflected * (0.23 + 0.93 * refraction));
    const vent = (1 - t) * bell((y - 0.76) * 0.73);
    shine(c, 0xff5423, vent * (0.17 + 0.46 * sq(sin(0.95 * x + z))));
    return c;
  }

  const length = wall.getLength();
  function frame(s) {
    const u = (s / length + 1) % 1;
    const { x, z } = wall.getPointAt(u),
      t = wall.getTangentAt(u);
    return { x, z, nx: -t.z, nz: t.x };
  }
  // Make the rock behind the pipes continuous all the way to the outside
  // edge. The ribs disappear into a broad, dark broken rim seen from above.
  const steps = round(length * 6);
  function cliff(i) {
    const s = ((i % steps) * length) / steps,
      { x, z } = frame(s);
    const a = x - gate.x,
      b = z - 9.4,
      l = hypot(a, b),
      dx = a / l,
      dz = b / l;
    const crown = height(x, z),
      door = z < 1.8 && abs(a) < 1.26;
    const foot = door ? 3.06 - 0.86 * abs(a) : -0.21;
    const h = door ? max(foot + 0.96, crown) : crown;
    const start = count();
    for (const [t, r, dark] of [
      [0, -0.02, 0],
      [0.1, 0.04, 0],
      [0.34, 0.17, 0],
      [0.46, 0.31, 0.11],
      [0.48, 0.18, 0.03],
      [0.79, 0.31, 0.1],
      [0.94, 0.73, 0.47],
      [1, 1.19, 0.56],
      [0.85, 2.54, 0.89],
      [0.49, 5.65, 1],
    ]) {
      const f = sin(6.1 * s + 2 * t) + 0.41 * cos(9.8 * s + 4 * t) + 0.25 * cos(27 * s - t * 5);
      const k = r + 0.068 * f + 0.17 * t * sin(3 * s + 5 * t);
      const y = lerp(foot, h, t) + 0.086 * sin(s * 3.4 + t * 7) - smooth(r, 0.95, 2.64) * 0.57;
      const c = mineral(x, y, z, s)
        .multiplyScalar(0.63 + 0.17 * f)
        .lerp(color(ink), dark);
      c.lerp(color(ink), smooth(r, 0.49, 2.32));
      if (r > 1) c.multiplyScalar(1 - smooth(r, 1, 5));
      v(x + dx * k, y, z + dz * k, c);
    }
    return start;
  }
  for (let i = 0; i < steps;) {
    const end = min(steps, i + 22);
    const { x, z } = frame(((i + end) * 0.5 * length) / steps);
    at(x, z);
    const first = g.i.length;
    let a = cliff(i);
    for (; i < end; i++) {
      const b = cliff(i + 1);
      for (let j = 0; j < 9; j++) quad(a + j, b + j, b + j + 1, a + j + 1);
      a = b;
    }
    reflect(first);
  }

  // Bundled basalt pipes. Recesses between the broad ribs carry ribbons
  // of sea light. The reflected pattern continues over the smaller flutes.
  function pipe(x, z, w, d, h, leanX, leanZ) {
    const first = g.i.length;
    const n = 9,
      phase = angle(),
      seam = range(0.31, 0.67);
    const start = count();
    const rings = [
      [0, 1.18, 0.51],
      [0.09, 1.02, 0.86],
      [0.24, 0.87, 1],
      [seam - 0.02, 0.92, 0.67],
      [seam, 1.04, 1.22],
      [0.87, 0.86, 0.78],
      [0.962, 0.78, 1],
      [1, 0.57, 0.52],
    ];
    const shape = Array.from({ length: n }, () => range(0.83, 1.17));
    for (const [t, r, bright] of rings) {
      const a = count();
      for (let i = 0; i < n; i++) {
        const f = phase + (i * tau) / n,
          radial = shape[i] * r;
        const u = x + w * radial * cos(f) + t * t * leanX;
        const b = z + d * radial * sin(f) + t * t * leanZ;
        const y = t * (h + 0.13) - 0.13 + (0.035 + 0.034 * t) * h * sin(f + phase);
        const c = mineral(u, y, b, f);
        c.lerp(color(ink), 0.63 * smooth(y, 2.67, 5.53));
        v(u, y, b, c, bright * (0.72 + 0.26 * sin(f * 3 + 0.4) + 0.24 * cos(f)));
      }
      if (a !== start) join(a - n, a, n);
    }
    cap(count() - n, n, v(x + leanX, h * 1.054, z + leanZ, mineral(x, h, z, phase), 0.83));
    if (w > 0.31) reflect(first);
  }
  for (let s = 0.17; s < length;) {
    const { x, z, nx, nz } = frame(s);
    const w = range(0.39, 0.78),
      h = height(x, z) * range(0.56, 1.03);
    s += w * range(1.06, 1.65);
    if (z > 15.56 || (z < 2.1 && abs(x - gate.x) < 1.85)) continue;
    at(x, z);
    const depth = w * 0.86;
    const dx = nx * range(-0.08, 0.14) + range(-0.14, 0.14),
      dz = nz * 0.07 + range(-0.13, 0.1);
    pipe(x - nx * (depth + 0.13), z - nz * (depth + 0.13), w, depth, h, dx, dz);
    for (let i = 0; i < 2; i++) {
      const a = (i - 0.5) * w * 0.95,
        r = w * range(0.28, 0.56);
      pipe(
        x - nx * (r + 0.09) + nz * a,
        z - nz * (r + 0.09) - nx * a,
        r,
        r,
        h * range(0.47, 0.96),
        dx * 0.73,
        dz * 0.74,
      );
    }
  }

  // A cut through the rock, with a receding throat and three concentric
  // lips. The keystone rises away from the player and the north-facing guard.
  function vault() {
    const { x, z } = gate;
    at(x, z);
    const arc = new T.CatmullRomCurve3(
      [
        [-0.87, -0.19],
        [-0.93, 0.67],
        [-0.85, 1.4],
        [-0.68, 1.98],
        [-0.31, 2.36],
        [0.06, 2.68],
        [0.51, 2.23],
        [0.83, 1.66],
        [0.88, 0.95],
        [0.89, -0.19],
      ].map(([a, b]) => new T.Vector3(a, b, 0)),
    );
    const span = 32;
    const inner = arc.getSpacedPoints(span);
    const profile = [
      [-1.48, 0.01, ink],
      [-0.99, 0.01, 0x210f23],
      [-0.51, 0.035, 0x611c27],
      [-0.14, 0.07, 0x31182a],
      [0.14, 0, 0x4e1e2c],
      [0.41, 0.07, 0xdc4420],
      [0.49, 0.14, 0xff9c39],
      [0.57, 0.23, 0x9e3731],
      [0.64, 0.35, 0x52233a],
      [0.46, 0.49, 0x291d38],
      [0.51, 0.56, fire],
      [0.59, 0.61, 0xbe3123],
      [0.65, 0.89, 0x693047],
      [0.55, 1.17, 0x392340],
      [0.28, 1.43, 0x2b2844],
    ];
    let prev;
    for (let j = 0; j < profile.length; j++) {
      const [depth, offset, c] = profile[j],
        a = count();
      for (let i = 0; i <= span; i++) {
        const p = inner[i],
          k = i / span,
          side = -cos(k * PI);
        const up = smooth(p.y, 0.53, 2.53);
        const r = offset + (0.026 + 0.038 * offset) * sin(i * 4.4 + 0.36 * j);
        const py = p.y + r * up;
        const f = sin(i * 2.2 + 0.51 * j) * 0.12 + 0.09 * cos(i * 4.9 - 0.15 * j);
        const pz = z + depth + 0.055 * cos(i * 3.5) + 0.6 * f - r * 0.28 * up;
        v(x + p.x + r * side, py, pz, c, 0.84 + f * 1.7 + 0.26 * up);
      }
      if (prev !== undefined) for (let i = 0; i < span; i++) quad(prev + i, prev + i + 1, a + i + 1, a + i);
      prev = a;
    }
    // Back wall and sunken sill; no step above the warp cell.
    const a = v(x - 1.8, -0.29, z - 1.38, ink);
    v(x + 1.8, -0.29, z - 1.38, ink);
    v(x + 1.8, 3.3, z - 1.38, ink);
    v(x - 1.8, 3.3, z - 1.38, ink);
    quad(a, a + 1, a + 2, a + 3);
    const b = v(x - 1.21, -0.021, z - 1.45, ink);
    v(x + 1.21, -0.021, z - 1.45, ink);
    v(x + 1.21, -0.021, z + 0.72, ink);
    v(x - 1.21, -0.021, z + 0.72, ink);
    quad(b, b + 3, b + 2, b + 1);

    // Split the outer lip into offset plates following the stone grain.
    for (const side of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const w = range(0.18, 0.34),
          h = range(2.6, 4.7) - 0.27 * j;
        pipe(x + side * (1.39 + j * 0.38), z + 0.12, w * 1.3, 0.37, h, -side * range(0.24, 0.7), -0.24);
      }
    }
  }
  vault();

  // A curved spine with pigment and radius at each joint. Transport the
  // section down the curve; the same cut is used on coral and lava runnels.
  function spine(nodes, n = 6) {
    const line = nodes.map(([x, y, z]) => new T.Vector3(x, y, z));
    let axis = new T.Vector3(0, 0, 1);
    for (let i = 0; i < line.length; i++) {
      const [x, y, z, w, c] = nodes[i],
        start = count();
      const up = (line[i + 1] || line[i])
        .clone()
        .sub(line[i - 1] || line[i])
        .normalize();
      if (abs(up.dot(axis)) > 0.98) axis.set(1, 0, 0);
      const side = axis.clone().cross(up).normalize();
      axis = up.clone().cross(side);
      for (let j = 0; j < n; j++) {
        const f = (j * tau) / n;
        const d = axis
          .clone()
          .multiplyScalar(w * cos(f))
          .addScaledVector(side, w * sin(f));
        v(x + d.x, y + d.y, z + d.z, c, 0.81 + 0.19 * cos(f));
      }
      if (i) join(start - n, start, n);
      if (!i || i === line.length - 1) cap(start, n, v(x, y, z, c), !i);
    }
  }

  // Darker shoulder rocks interrupt the silhouette, especially above the
  // water in the foreground. Leave air between the crowns of the tall ribs.
  for (let s = 0.22; s < length; s += range(0.8, 1.41)) {
    const { x, z } = frame(s),
      dx = (x - gate.x) / 8,
      dz = (z - 9.6) / 8;
    for (let i = 0; i < 3; i++) {
      const u = x + dx * (1.6 + i * 1.2),
        f = z + dz * (1.6 + i * 1.2);
      const w = range(0.72, 1.14),
        h = height(x, z);
      const capY = z > 15.6 ? range(0.29, 0.59) + 0.49 * i : h * range(0.94, 1.14) - 0.25 * i;
      const d = min(capY + 0.15, range(1.26, 2.76));
      const c = mix(0x33395d, 0x152341, 0.5 * i);
      at(u, f);
      stone(u, capY - d, f, w, d, w * 1.11, ink, c, 8);
    }
  }

  // Gaps between the broad ribs carry hanging curtains of calcite.
  // Keep the lower spur of each pointed arch outside the open tile centres.
  for (const side of [-1, 1]) {
    for (const [cx, cz, span, h] of [
      [2.96, 1.73, 1.25, 4.15],
      [5.98, 3.53, 1.38, 3.67],
      [7.65, 7.78, 1.42, 3.72],
      [7.64, 10.92, 1.57, 3.25],
    ]) {
      const x = gate.x + side * cx,
        z = cz,
        warm = cz < 5;
      const u = cz < 3 ? 0.9 : cz < 5 ? 0.54 : 0.04,
        f = sqrt(1 - u * u);
      const H = h * (side > 0 ? 0.67 : 1);
      at(x, z);
      for (const dir of [-1, 1]) {
        const line = [];
        for (const [t, k, r] of [
          [1, 0.19, 0.38],
          [0.96, 0.59, 0.28],
          [0.78, 0.86, 0.27],
          [0.44, 1, 0.29],
          [0, 1.14, 0.33],
        ]) {
          const a = span * t * dir;
          const px = x + side * (u * a + 0.17),
            pz = z + f * a - 0.08;
          const c = mineral(px, H * k, pz, t * 1.9);
          line.push([px, H * k, pz, r, c]);
        }
        spine(line, 7);
      }
      for (let j = 0; j < 7; j++) {
        const a = range(-0.79, 0.79) * span,
          py = H * (1.11 - 0.22 * abs(a));
        const px = x + side * u * a,
          pz = z + f * a;
        const l = range(0.24, 0.97);
        spine(
          [
            [px, py + 0.26, pz, 0.168, basalt],
            [px, py - 0.14, pz, 0.132, warm ? plum : 0x255070],
            [px - side * 0.066, py - l, pz + 0.048, 0.018, warm ? 0xff8451 : 0x56ced0],
          ],
          5,
        );
      }
    }
  }

  // Buried scree forms a continuous contact between fluted stone and sand.
  for (let s = 0; s < length; s += range(0.21, 0.55)) {
    const { x, z, nx, nz } = frame(s);
    if (z < 2 && abs(x - gate.x) < 1.04) continue;
    const w = range(0.15, 0.45),
      h = w * range(0.64, 1.8) * (z > 15.4 ? 0.72 : 1);
    const c = mineral(x, 0.44, z, s);
    at(x, z);
    stone(x - nx * w * 0.78, -0.065, z - nz * w * 0.78, w, h, w * 0.88, ink, c);
    for (let j = 0; j < 2; j++) {
      const d = range(-0.021, 0.054),
        r = range(0.063, 0.132),
        t = range(-0.13, 0.13);
      stone(
        x + nx * d + nz * t,
        -0.023,
        z + nz * d - nx * t,
        r,
        r * range(0.32, 1.44),
        r * 0.77,
        basalt,
        mix(c, z < 5 ? 0xffb064 : 0x75c3ab, range(0.12, 0.57)),
        6,
      );
    }
  }

  // Prismatic growths, bright at the broken terminations. Adjacent faces
  // alternate between the transmission colour and a darker internal plane.
  const cold = [0x192858, 0x087ca0, 0x35eed8, light(ivory, 1.74)];
  const solar = [0x611539, 0xd53226, fire, gold];
  function crystals(x, y, z, size, palette) {
    at(x, z);
    const [root, shade, lit, tip] = palette;
    const phase = angle();
    for (let j = 0; j < 7; j++) {
      const a = phase + j * 2.4,
        spread = j ? 0.24 + 0.041 * j : 0.065;
      const h = size * (j ? range(0.29, 0.83) : 1),
        r = h * range(0.106, 0.178);
      const dx = cos(a) * spread * (palette === cold ? 0.8 : 1),
        dz = sin(a) * spread * 0.7;
      const cx = x + 0.35 * dx * size,
        cz = z + 0.35 * dz * size,
        n = 5;
      const base = count();
      for (const [k, m, c] of [
        [0, 0.73, root],
        [0.29, 1, shade],
        [0.78, 0.84, lit],
      ]) {
        const start = count();
        for (let i = 0; i < n; i++) {
          const b = a + (i * tau) / n;
          v(
            cx + dx * k * h + m * r * cos(b),
            y + k * h,
            cz + dz * k * h + m * r * sin(b),
            i === 1 ? mix(c, tip, k * 0.81) : c,
            [0.39, 1, 0.82, 0.43, 0.94][i],
          );
        }
        if (k) join(start - n, start, n);
      }
      cap(base + 2 * n, n, v(cx + dx * h, y + h, cz + dz * h, tip));
    }
  }

  // Split basalt around a narrowing incandescent core. Offset the two
  // shoulders independently so the hot vein breaks through in pockets.
  function flow(path, r) {
    const shape = [
      [-3.56, -0.97, plum],
      [-2.36, 0.25, 0x802137],
      [-1, 0.51, 0xe32914],
      [-0.45, 0.62, fire],
      [-0.18, 0.68, gold],
      [0.3, 0.66, fire],
      [0.98, 0.56, 0xfc360f],
      [1.6, 0.29, 0x94233c],
      [2.9, -0.83, plum],
    ];
    const countAlong = (path.length - 1) * 3;
    for (let i = 0; i <= countAlong; i++) {
      const j = min(floor(i / 3), path.length - 2),
        t = i / 3 - j;
      const a = path[j],
        b = path[j + 1],
        dx = b[0] - a[0],
        dy = b[1] - a[1];
      const u = lerp(a[0], b[0], t),
        f = lerp(a[1], b[1], t),
        z = lerp(a[2], b[2], t);
      const w =
        r *
        lerp(a[3], b[3], t) *
        (0.55 + 0.4 * smooth(f, 0.41, 2.62)) *
        (0.9 + 0.32 * sin(u * 21 + 13 * f) + 0.23 * cos(i * 3));
      const k = count();
      for (const [d, h, c] of shape) {
        const tilt = 0.22 * sin(5 * f + 3 * u);
        const s = (w * (d * (1 + 0.24 * cos(i * 1.6 + d)) + 0.52 * cos(1.5 * i))) / hypot(dx, dy);
        const depth = z + r * (h + 0.86 + tilt * d);
        v(
          u - dy * s,
          f + dx * s,
          min(depth, 1.69 + 0.47 * smooth(f, 2.08, 2.71)),
          c,
          0.94 + 0.19 * cos(i * 3 + d),
        );
      }
      const n = shape.length;
      if (i) for (let m = k; m < k + n - 1; m++) quad(m - n, m, m + 1, m + 1 - n);
    }
  }
  at(gate.x, gate.z);
  for (const side of [-1, 1]) {
    const x = gate.x;
    const vein = [
      [0.27, 4.89, 1.44, 0.2],
      [0.23, 4.36, 1.52, 0.67],
      [0.78, 3.87, 1.67, 0.53],
      [0.68, 3.48, 1.72, 1.15],
      [1.29, 2.92, 1.79, 0.64],
      [1.21, 2.65, 1.85, 0.78],
      [1.48, 2.13, 1.81, 0.61],
      [1.43, 1.42, 1.75, 0.42],
      [1.61, 0.88, 1.62, 0.7],
      [1.52, 0.13, 1.62, 1.46],
    ].map(([a, y, z, w], i) => [x + side * (a + 0.082 * sin(i * 2 + side)), y + 0.13 * side, z, w]);
    flow(vein, 0.122);
    flow(
      [
        vein[4],
        [x + side * 1.66, 2.81, 1.75, 1],
        [x + side * 1.79, 2.38, 1.68, 0.71],
        [x + side * 2.31, 2.15, 1.64, 0.11],
      ],
      0.059,
    );
    flow(
      [
        vein[2],
        [x + side * 0.98, 3.76, 1.62, 1.04],
        [x + side * 1.64, 3.99, 1.49, 0.21],
        [x + side * 1.88, 3.69, 1.37, 0.09],
      ],
      0.074,
    );
    flow(
      [
        [x + side * 2.52, 2.1, 1.49, 0.05],
        [x + side * 2.26, 1.28, 1.55, 0.72],
        [x + side * 2.41, 1.01, 1.54, 0.6],
        [x + side * 2.18, 0.28, 1.61, 1.13],
      ],
      0.064,
    );
    const foot = x + side * 1.62;
    for (let j = 0; j < 4; j++) {
      const u = foot + side * range(-0.37, 0.4),
        z = range(1.4, 1.49);
      stone(u, -0.047, z, 0.34, range(0.21, 0.68), 0.25, 0x4d162f, 0xa6392d);
    }
    crystals(foot, 0.13, 1.49, side < 0 ? 1.04 : 0.8, solar);
    crystals(x + side * 3.33, 0.06, 2.45, 0.62, solar);
    crystals(x + side * 5.25, 0.03, 4.31, side > 0 ? 0.9 : 0.49, solar);
    at(x, gate.z);
    for (let i = 0; i < 22; i++) {
      const a = range(0.73, 2.61),
        y = range(0.32, 3.71),
        r = range(0.009, 0.033);
      stone(x + side * a, y, range(1.8, 2.14), r, r * 2, r * 0.84, fire, gold, 4);
    }
  }

  // A fringe of returning surf and the thinner lines left as the sheet
  // draws back. Follow the same control curve that sank the sand under it.
  const coast = pool.getLength();
  for (let s = 0; s < coast; s += 0.76) {
    const p = pool.getPointAt(s / coast);
    if (rim(p.x, p.z) < 0.24) continue;
    at(p.x, p.z);
    for (let j = 0; j < 3; j++) {
      const list = [],
        n = j === 0 ? 14 : floor(range(6, 14));
      const width = j === 0 ? 0.039 : range(0.008, 0.023);
      for (let i = 0; i <= n; i++) {
        const t = i / n,
          f = ((s + 0.76 * t) % coast) / coast,
          q = pool.getPointAt(f),
          d = pool.getTangentAt(f);
        const drift = 0.055 * sin(f * 41 * PI) + 0.024 * sin(f * 153 * PI);
        const k = [0.018 + drift * 0.31, 0.145 + drift, -0.14 + drift][j];
        const x = q.x - d.z * k,
          z = q.z + d.x * k;
        const y = j === 1 ? wave(x, z) + 0.013 : 0.006;
        const c = j === 0 ? mix(0x5cfff4, ivory, 0.48 + 0.49 * sin(s * 6 + t * 3)) : 0x7ee4d0;
        list.push([x, y, z, width * (0.065 + sin(PI * t)) * range(0.65, 1.36), c]);
        if (random() < 0.31 && !j) {
          const r = range(0.012, 0.049);
          stone(
            x + range(-0.099, 0.099),
            0.003,
            z + range(-0.097, 0.097),
            r,
            0.011,
            r * 0.62,
            0x3fd8ce,
            ivory,
            4,
          );
        }
      }
      stroke(list);
    }
  }

  // Stretched reflections, with a few hard pinpoints among the soft flecks.
  function glint(x, y, z, r, c) {
    const a = v(x, y, z, c, 1.8);
    for (let j = 0; j < 8; j++) {
      const u = (j * PI) / 4,
        w = j % 2 ? max(0.003, r * 0.19) : r;
      v(x + cos(u) * w, y - sin(u) * w * 0.73, z + sin(u) * w * 0.91, c, j % 2 ? 1.45 : 0.71);
    }
    cap(a + 1, 8, a);
  }
  for (let i = 0; i < 216; i++) {
    const x = range(4.72, 15.24),
      z = range(10.57, 18.53);
    if (bank(x, z) < 0.23 || well(x, z) < 1.17 || rim(x, z) < 0.32) continue;
    at(x, z);
    const u = range(0.037, 0.24),
      a = range(-0.35, 0.33);
    const c = pick([0x55e1eb, 0x6df5ed, 0x3ebedc, 0x9cffff]);
    stroke(
      [-1, -0.43, 0.28, 1].map((t) => {
        const p = x + t * u,
          q = z + u * (a * t + 0.13 * cos(2.5 * t));
        return [p, wave(p, q) + 0.012, q, abs(t) < 1 ? range(0.009, 0.024) : 0.002, c];
      }),
    );
    if (random() < 0.088) glint(x, 0.002, z, range(0.043, 0.103), ivory);
  }

  // The air well opens toward the south warp. Broken concentric ridges,
  // eddies and pearl-like air pockets rise through the darkest water.
  function ripple(x, z, rx, rz, a, sweep, w, c) {
    at(x, z);
    const line = [],
      steps = max(7, ceil(sweep * rx * 10));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        f = a + t * sweep,
        r = 1 + 0.024 * sin(6 * f + a) + 0.021 * cos(9 * f + z) - 0.074 * t;
      const u = x + rx * cos(f) * r,
        b = z + rz * sin(f) * r;
      line.push([u, wave(u, b) + 0.014, b, w * (0.045 + sin(PI * t)) * (1 + 0.39 * cos(f * 13)), c]);
    }
    stroke(line);
  }
  for (let j = 0; j < 15; j++) {
    const r = 0.31 + 0.061 * j,
      a = angle();
    ripple(
      dive.x - 0.5,
      dive.z - 0.52,
      r * 2.15,
      r * 1.23,
      a,
      range(0.62, 1.93),
      range(0.009, 0.034),
      mix(0x174986, 0x60f5ff, (r - 0.25) * range(0.41, 1.03)),
    );
  }
  for (const [x, z] of [
    [8.48, 17.24],
    [11.42, 17.56],
    [9.07, 16.43],
    [10.61, 16.62],
  ]) {
    ripple(x, z, 0.29, 0.19, 0.3, 4.97, 0.016, 0x66dfff);
    ripple(x, z, 0.18, 0.11, 2.4, 3.91, 0.012, ivory);
    for (let j = 0; j < 8; j++) {
      const u = x + range(-0.16, 0.16),
        f = z + range(-0.14, 0.14);
      const h = 0.033 + 0.62 * sq(random()),
        r = range(0.018, 0.067);
      stone(u, h - r, f, r, 1.83 * r, r, 0x114a99, 0x59eff9, 6);
      glint(u - 0.31 * r, h + 0.63 * r, f + 0.27 * r, r * 0.48, ivory);
    }
  }

  // Tide gardens on the lower ledges. Blade sections are folded down the
  // midrib; longer leaves curl out and back over the smaller new growth.
  function wrack(x, y, z, h) {
    const phase = angle();
    const tip = pick([0x97e66f, 0x43f4c2, 0x84d5cf, 0xb6ec77]);
    for (let i = 0; i < 9; i++) {
      const a = phase + i * 2.4,
        r = range(0.4, 0.88) * h,
        l = range(0.51, 1.02) * h;
      for (let j = 0; j <= 4; j++) {
        const t = j * 0.25,
          b = a + 0.31 * t + 0.21 * cos(t * 6 + i);
        const f = r * (0.084 + 0.16 * t + 0.76 * t * t),
          w = j === 4 ? 0.003 : (0.026 + 0.096 * sin(PI * t)) * h;
        const u = x + f * cos(b),
          v0 = z + f * sin(b),
          k = count();
        const py = y + l * (1.41 * t - 0.57 * t * t - 0.26 * t ** 4);
        const c = t < 0.56 ? mix(0x102f4a, 0x0e987f, t * 1.83) : mix(0x0e987f, tip, (t - 0.56) * 2.24);
        v(u - w * sin(b), py, v0 + w * cos(b), c, 0.74);
        v(u, py + w * 0.61, v0, c, 1.21);
        v(u + w * sin(b), py, v0 - w * cos(b), c);
        if (j) {
          quad(k - 3, k, k + 1, k - 2);
          quad(k - 2, k + 1, k + 2, k - 1);
        }
      }
    }
  }
  // Branching sea fans grow in a plane across the current. Split the
  // branch just before its tip and put a pale polyp on each termination.
  function fan(x, y, z, h, turn) {
    const cs = cos(turn),
      sn = sin(turn);
    const c = pick([0xff5261, 0xff622e, 0xfc4881, 0xfb7433]);
    function stem(u, b, dir, len, r, n) {
      const a = dir + range(-0.36, 0.36),
        dx = sin(a) * len,
        dy = cos(a) * len;
      const px = x + u * cs,
        pz = z + u * sn,
        k = b / h;
      const p = x + (u + dx) * cs,
        q = z + (u + dx) * sn;
      const end = n === 0 ? mix(c, 0xffbf67, 0.54) : c;
      spine(
        [
          [px, y + b, pz, r, mix(0x90204e, c, k * 2.3)],
          [px + dx * cs * 0.72, y + b + 0.41 * dy, pz + dx * sn * 0.72, r * 0.78, c],
          [p, y + b + dy, q, r * 0.53, end],
        ],
        5,
      );
      if (n === 0) stone(p, y + b + dy - r * 0.35, q, r * 0.92, r * 1.27, r * 0.91, c, 0xffc591, 4);
      else
        for (const side of [-1, 1]) {
          stem(u + dx, b + dy, a * 0.64 + side * range(0.52, 1.05), len * range(0.64, 0.95), r * 0.71, n - 1);
        }
    }
    stem(0, 0, 0.04, 0.38 * h, h * 0.091, 3);
  }
  function sponge(x, y, z, h) {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4,
        r = range(0.11, 0.21) * h,
        d = (i ? 0.36 : 0) * h;
      const u = x + cos(a) * d,
        f = z + sin(a) * d;
      const l = i ? h * range(0.46, 0.87) : h;
      for (const [t, w, c] of [
        [0, 0.61, plum],
        [0.74, 0.86, 0xd45b27],
        [1, 1, 0xffb32d],
        [0.99, 0.74, 0xffed80],
        [0.84, 0.53, 0x82203d],
      ]) {
        const k = count();
        for (let j = 0; j < 7; j++) {
          const b = (tau * j) / 7;
          v(
            u + r * w * cos(b) + cos(a) * l * t * 0.24,
            y + l * t,
            f + r * w * sin(b) + sin(a) * l * t * 0.24,
            c,
          );
        }
        if (t) join(k - 7, k, 7);
      }
      cap(count() - 7, 7, v(u + cos(a) * l * 0.2, y + l * 0.71, f + sin(a) * l * 0.2, plum));
    }
  }

  for (let s = 0; s < length; s += 0.43) {
    const { x, z } = frame(s);
    if (z < 15.31) continue;
    const dx = (x - gate.x) / 8,
      dz = (z - 9.7) / 8;
    for (const offset of [0.45, 0.94, 1.54, 2.21]) {
      const u = x + dx * offset,
        f = z + dz * offset + 0.068;
      at(u, f);
      const r = range(0.26, 0.49) + offset * 0.155;
      const h = 0.24 + 0.25 * offset + range(0.04, 0.27);
      const c = mix(0x358897, 0x252448, smooth(offset, 0.21, 1.69));
      stone(u, -0.059, f, r, h, r, ink, c, 7, angle(), offset > 1.46);
      if (offset > 1.46 || random() < 0.39) continue;
      const u1 = u + 0.07,
        b = h * 0.77,
        size = range(0.24, 0.5);
      if (offset > 0.6 && random() < 0.28) fan(u1, b, f, size * 1.23, range(-0.7, 0.72));
      else if (random() < 0.26) sponge(u1, b, f, size * 0.67);
      else wrack(u1, b, f, size);
    }
  }
  for (const side of [-1, 1]) {
    // Both shores narrow at the back of the basin. Set plants into solid
    // rock, leaving the one-tile passage at the western elbow unobstructed.
    for (const [cx, z, h] of [
      [6.55, 5.65, 0.71],
      [7.66, 7.74, 0.89],
      [7.69, 9.12, 0.55],
      [7.68, 11.3, 1.06],
      [7.65, 12.53, 0.66],
      [7.67, 14.08, 0.78],
      [7.65, 15.37, 0.55],
    ]) {
      const x = gate.x + side * (cx + 0.024),
        f = z + side * 0.16;
      at(x, f);
      stone(x, -0.048, f, 0.284, 0.31, 0.43, basalt, jade);
      wrack(x, 0.13, f, h * 0.59);
      if (z < 8 || (z > 10 && z < 12) || (z > 13 && z < 15)) {
        crystals(x, 0.13, f, h, cold);
        glint(x - side * 0.091, 0.15 + h * 0.92, f + 0.072, 0.067, ivory);
      } else fan(x, 0.16, f, h * 1.2, side * 0.99);
      sponge(x, 0.079, f + 0.34, 0.36);
    }
  }

  // Chipped, nearly flush plates and winnowed gravel. Repeat the colours
  // of the bed under each pocket, including across the wet/dry transition.
  function chip(x, z, r, turn, c, h) {
    const n = r > 0.124 ? 8 : 5;
    const a = count(),
      cs = cos(turn),
      sn = sin(turn),
      d = range(0.43, 0.77);
    for (let i = 0; i < n; i++) {
      const f = (i * tau) / n,
        l = r * range(0.8, 1.16);
      const u = cos(f) * l,
        b = sin(f) * l * d;
      v(x + u * cs - b * sn, 0.001, z + u * sn + b * cs, c, 0.51 + 0.21 * cos(turn + f));
    }
    if (n === 8) {
      for (let i = 0; i < n; i++) {
        const j = (a + i) * 3;
        v(
          lerp(x, g.p[j], 0.84),
          h * 0.72,
          lerp(z, g.p[j + 2], 0.84),
          c,
          1 + 0.13 * cos(turn + (i * tau) / n),
        );
      }
      join(a, a + n, n);
    }
    cap(count() - n, n, v(x, h, z, c, 1.15));
  }
  for (let i = 0; i < 440; i++) {
    const x = range(2.38, 17.6),
      z = range(1.89, 16.38);
    const edge = rim(x, z),
      s = bank(x, z);
    if (edge < 0.09 || s > -0.14) continue;
    const wear = abs(x - lane(z));
    const tide = smooth(s, -3, -0.4);
    const turn = 0.31 * sin(z * 3 + x) + range(-0.62, 0.62);
    const broad = (edge < 1.24 || (wear > 1.04 && random() < 0.27)) && s < -0.4;
    const radius = broad ? range(0.15, 0.37) : range(0.026, 0.108);
    const base = sand(x, z, edge, s);
    const c = mix(base, pick([0xd18867, 0xfcd494, 0x935054, 0xffda8d]), range(0.12, 0.51));
    c.lerp(color(0x337f83), tide * 0.38);
    at(x, z, 6);
    for (let j = 0; j < 6; j++) {
      const r = j === 0 ? radius : radius * range(0.11, 0.52);
      const a = x + (j ? range(-0.33, 0.33) : 0),
        b = z + (j ? range(-0.24, 0.24) : 0);
      if (bank(a, b) > -r - 0.082 || rim(a, b) < 0.01) continue;
      chip(a, b, r, turn + range(-0.25, 0.25), light(c, range(0.74, 1.33)), min(0.04, 0.004 + r * 0.14));
    }
  }

  // A narrow line of iron in the joints between cooling lava plates.
  // Offset the lit lower lip from the fracture, fading both into the trail.
  for (let j = 0; j < 48; j++) {
    const x = range(3.1, 16.8),
      z = range(2.26, 9.3);
    if (rim(x, z) < 0.21 || abs(x - lane(z)) < 1.31) continue;
    const line = [],
      sign = x < gate.x ? 1 : -1;
    let a = x,
      f = z;
    for (let i = 0; i < 8; i++) {
      if (bank(a, f) > -0.82 || rim(a, f) < 0.048 || abs(a - lane(f)) < 0.64) break;
      line.push([a, 0.003, f, range(0.009, 0.024), 0x945349]);
      a += sign * range(0.063, 0.248);
      f += range(-0.14, 0.18);
    }
    if (line.length < 3) continue;
    at(x, z, 6);
    line[0][3] = line.at(-1)[3] = 0.002;
    stroke(line);
    stroke(line.map(([a, b, f, w]) => [a, b + 0.002, f + 0.024, w * 0.53, 0xffd59c]));
  }

  // Ribbed fan shells and five-armed, gold-dotted stars on the tidal flats.
  function scallop(x, z, w, turn) {
    const c = pick([0xffb595, 0xffcab4, 0xffcca0, 0xefa49b]);
    const base = v(x, 0.009, z, 0xb96056);
    for (let i = 0; i <= 18; i++) {
      const f = turn + (i / 18 - 0.5) * 1.91,
        l = w * (i % 2 ? 0.94 : 1) * (0.89 + 0.11 * sin((i * PI) / 18));
      const u = l * cos(f),
        b = l * sin(f);
      const k = v(x + 0.58 * u, i % 2 ? 0.028 : 0.043, z + 0.58 * b, c, i % 2 ? 0.58 : 1.1);
      v(x + u, 0.01, z + b, pearl);
      if (i) {
        tri(base, k, k - 2);
        quad(k - 2, k, k + 1, k - 1);
      }
    }
  }
  function star(x, z, r) {
    const a = angle(),
      c = pick([0xff6142, 0xfa802f, 0xff524e]);
    const middle = v(x, 0.044, z, 0xffbf65);
    for (let j = 0; j < 5; j++) {
      const u = a + (tau * j) / 5,
        l = range(0.81, 1.1) * r;
      const k = v(x + 0.39 * r * cos(u - 0.62), 0.009, z + 0.39 * r * sin(u - 0.62), 0xc24043);
      v(x + 0.38 * l * cos(u), 0.034, z + 0.38 * l * sin(u), c);
      v(x + l * cos(u + 0.12), 0.012, z + l * sin(u + 0.12), c);
    }
    for (let j = 0; j < 5; j++) {
      const k = middle + 1 + 3 * j,
        b = middle + 1 + 3 * ((j + 1) % 5);
      tri(middle, k + 1, k);
      tri(middle, b, k + 1);
      tri(k, k + 1, k + 2);
      tri(k + 1, b, k + 2);
      const t = a + (tau * j) / 5;
      glint(x + 0.36 * r * cos(t), 0.038, z + 0.36 * r * sin(t), 0.013, pearl);
    }
  }
  for (const [x, z, w] of [
    [4.11, 11.81, 0.24],
    [5.48, 10.38, 0.16],
    [7.62, 9.62, 0.226],
    [11.77, 9.04, 0.17],
    [13.95, 10.38, 0.195],
    [16.44, 12.83, 0.22],
    [16.23, 14.08, 0.138],
  ]) {
    at(x, z, 6);
    star(x, z, w);
    for (let j = 0; j < 4; j++) {
      const a = x + range(-0.57, 0.57),
        f = z + range(-0.45, 0.46);
      if (bank(a, f) < -0.37 && rim(a, f) > 0.24) scallop(a, f, range(0.08, 0.187), angle());
    }
  }

  // Smaller vents between the uprights. The mineral shelves on the cooler
  // side turn pale turquoise; close to the cleft they catch a hot gold rim.
  function shelf(x, y, z, w, c, edge) {
    const base = count(),
      n = 11;
    for (const [h, s, tint] of [
      [-0.31, 0.47, plum],
      [-0.076, 0.93, c],
      [0, 1, edge],
      [0.12, 0.82, c],
    ]) {
      const k = count();
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          r = w * s * (1 + 0.068 * cos(4 * a + x));
        v(x + r * cos(a), y + w * (h + 0.098 * sin(a * 3) + 0.12 * cos(a)), z + 0.69 * r * sin(a), tint);
      }
      if (base !== k) join(k - n, k, n);
    }
    cap(count() - n, n, v(x, y + 0.22 * w, z, plum));
  }
  for (const side of [-1, 1]) {
    for (const [r, f, h, w] of [
      [2.94, 2.32, 1.12, 0.39],
      [4.08, 2.38, 1.68, 0.32],
      [5.06, 4.28, 0.55, 0.37],
      [6.64, 5.61, 1.54, 0.31],
      [7.65, 9.45, 1.67, 0.33],
      [7.77, 12.94, 1.2, 0.36],
    ]) {
      const x = gate.x + side * r,
        y = h * range(0.8, 1.18);
      at(x, f);
      for (let j = 0; j < 4; j++) {
        const dx = 0.118 * sin(j * 4.6),
          size = w * (1 - 0.14 * j);
        shelf(x + dx, y + j * 0.184, f, size, f < 5 ? 0xac3431 : jade, f < 5 ? gold : mint);
      }
    }
    const x = gate.x + side * 3.6;
    at(x, 2.33);
    stone(x, -0.046, 2.28, 0.51, 0.58, 0.34, plum, 0xb34b3e);
    crystals(x, 0.28, 2.36, side < 0 ? 1.17 : 0.83, solar);
    glint(x - side * 0.03, side < 0 ? 1.28 : 0.98, 2.51, 0.064, gold);
  }

  // Low, staggered basalt lips continue into the tunnel. Only their
  // edges pick up the orange light from deeper in the volcanic passage.
  at(gate.x, gate.z);
  for (let j = 0; j < 5; j++) {
    const z = gate.z - 0.14 * j - 0.14;
    const line = [];
    for (let i = -5; i <= 5; i++) {
      const x = gate.x + i * 0.164,
        warm = sq(i / 5);
      line.push([
        x,
        0.004,
        z + 0.028 * cos(i * 1.37 + j),
        0.023 + warm * 0.019,
        mix(ink, 0xff6526, warm * range(0.1, 0.57)),
      ]);
    }
    stroke(line);
  }
  for (let i = 0; i < 21; i++) {
    const x = gate.x + pick([-1, 1]) * range(0.48, 0.84);
    const y = range(0.08, 1.97);
    glint(x, y, range(0.35, 0.88), range(0.009, 0.024), fire);
  }

  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  for (const { p, c, i, pass } of bins.values()) {
    if (!i.length) continue;
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    geometry.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    geometry.setIndex(i);
    geometry.computeVertexNormals();
    const mesh = new T.Mesh(geometry, material);
    mesh.userData.fieldMaterial = pass;
    mesh.receiveShadow = true;
    mesh.castShadow = pass === 0;
    root.add(mesh);
  }
}
