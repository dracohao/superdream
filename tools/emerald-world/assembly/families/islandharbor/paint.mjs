import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  TubeGeometry,
  TorusGeometry,
  CatmullRomCurve3,
  Vector3,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const roles = new Map();
function register(bank, role, codes) {
  for (const code of codes) roles.set(bank + "/" + code, role);
}
register("General", "sea", [368]);
register("General", "wash", [384, 385, 393, 408, 410]);
register("IslandHarbor", "ridge", [513]);
register("IslandHarbor", "wall", [524, 532, 533, 541, 933, 941]);
register("IslandHarbor", "lintel", [517, 518, 519]);
register("IslandHarbor", "jamb", [525, 527]);
register("IslandHarbor", "passage", [526]);
register("IslandHarbor", "quay", [536, 929]);
register("IslandHarbor", "pier", [928]);
register("IslandHarbor", "corner", [961, 965]);
register("IslandHarbor", "facing", [543, 554, 555, 558]);
register("IslandHarbor", "landing", [568, 569, 570, 576, 577, 578]);
register("IslandHarbor", "reef", [962, 963]);

export function paint(reading, scene) {
  // Same plan, different exposure. Cooler salt-bleached oak and iron on the rock.
  const weathered = reading.id === "26.67";
  scene.name = weathered ? "Navel Rock Harbor" : "Birth Island Harbor";
  const iron = weathered ? 0x354653 : 0x315657;
  const oak = weathered ? 0x765446 : 0x905636;
  const brass = weathered ? 0xae8960 : 0xd3a363;
  scene.userData.indoor = false;
  const { width, height, cells, actors, exits } = reading;
  const openings = [...actors, ...exits];
  const reserved = new Set(openings.map(({ x, z }) => z * width + x));
  const kinds = cells.map((cell) => {
    const role = roles.get(cell.key);
    if (!role) throw Error("Unsupported harbor key " + cell.key);
    return role;
  });
  function at(x, z) {
    if (x >= 0 && x < width && z >= 0 && z < height) return kinds[z * width + x];
  }
  const wet = (role) => role === "sea" || role === "wash";
  const box = (x, y, z, w, h, d, color) => sculpt(scene, new BoxGeometry(w, h, d), color, x, y, z);
  // Bake the sheltered foot and worn upper edge into the existing vertex colors.
  function shade(mesh, bottom, top) {
    const g = mesh.geometry,
      p = g.attributes.position,
      colors = [];
    g.computeBoundingBox();
    const { min, max } = g.boundingBox;
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) - min.y) / (max.y - min.y);
      colors.push(...new Color(bottom).lerp(new Color(top), t).toArray());
    }
    g.setAttribute("color", new Float32BufferAttribute(colors, 3));
    mesh.material.vertexColors = true;
    return mesh;
  }

  // Thin inlays and water crests taper to points instead of standing proud.
  function sliver(x, y, z, length, depth, color, skew = 0) {
    const g = new BufferGeometry();
    g.setAttribute(
      "position",
      new Float32BufferAttribute(
        [-length / 2, 0, 0, skew, 0, depth / 2, length / 2, 0, 0, skew, 0, -depth / 2],
        3,
      ),
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    return sculpt(scene, g, color, x, y, z);
  }

  // Continuous sea and cliff aprons run past the ends of the playable grid.
  // Keep the ferry channel open, including when the boat has departed.
  let seed = weathered ? 675 : 592;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const { sin, cos, PI, exp } = Math;
  const tau = 2 * PI;
  const mix = (a, b, t) => new Color(a).lerp(new Color(b), t);
  const clamp = (t) => Math.min(1, Math.max(0, t));

  // Indexed strips share normals along the water and across each worn ledge.
  function surface() {
    const positions = [],
      colors = [],
      indices = [];
    function point(x, y, z, tint) {
      positions.push(x, y, z);
      colors.push(...new Color(tint).toArray());
      return positions.length / 3 - 1;
    }
    function tri(a, b, c) {
      indices.push(a, b, c);
    }
    function quad(a, b, c, d) {
      indices.push(a, b, c, a, c, d);
    }
    function finish(material = 0) {
      const g = new BufferGeometry();
      g.setAttribute("position", new Float32BufferAttribute(positions, 3));
      g.setAttribute("color", new Float32BufferAttribute(colors, 3));
      g.setIndex(indices);
      sculpt(scene, g, 0xffffff, 0, 0, 0, material);
    }
    return { point, tri, quad, finish, xyz: (i) => positions.slice(i * 3, i * 3 + 3) };
  }

  const sea = surface();
  const shoals = weathered
    ? [
        [3, 11, 3, 2],
        [12, 14, 2, 4],
        [6, 19, 4, 3],
        [9, -4, 6, 5],
      ]
    : [
        [12, 11, 3, 2],
        [4, 15, 3, 4],
        [10, 19, 4, 2],
        [6, -4, 6, 5],
      ];
  for (let j = 0; j <= 96; j++) {
    for (let i = 0; i <= 56; i++) {
      const x = i / 2 - 6 + rand() * 0.25,
        z = j / 2 - 17 + rand() * 0.25;
      const u = x + 0.38 * sin(z * 2 + x),
        v = z + 0.24 * sin(3 * x - z);
      const sand = Math.max(...shoals.map(([a, b, w, d]) => exp(-(((u - a) / w) ** 2 + ((v - b) / d) ** 2))));
      const dock = Math.abs(x - 8) < 3.6 ? 5.55 : 4.5;
      const near = exp(-Math.abs(v - dock - 0.55) * 0.85);
      const ripple = 0.04 * sin(u * 3 + v) + 0.06 * cos(2 * v - u) + rand() * 0.06;
      const depth = clamp(0.95 * sand + near + ripple + 0.11 * sin(0.77 * u + 0.45 * v));
      const tint = mix(weathered ? 0x20527c : 0x196784, weathered ? 0x51bfbf : 0x68cdb4, depth);
      const shade = clamp((dock + 0.62 - z) * 2) * clamp(z - 2);
      tint.lerp(new Color(0x17445b), 0.78 * shade);
      const p = sea.point(x, -0.36, z, tint);
      if (i && j) sea.quad(p - 58, p - 1, p, p - 57);
    }
  }
  sea.finish(1);

  // The water material is opaque. Model the drowned terraces in its own
  // surface, with height and color falling together at the edge of each fan.
  function coralBank(x, z, w, d) {
    const reef = surface();
    for (let j = 0; j < 21; j++) {
      const a = rand() * tau,
        r = Math.sqrt(rand());
      const X = x + w * r * cos(a),
        Z = z + d * r * sin(a);
      const radius = 0.22 + rand() * 0.71;
      const hue = mix(0x236578, weathered ? 0x47aab3 : 0x50b19e, rand());
      const center = reef.point(X, -0.336, Z, hue);
      let last;
      const lobes = Array.from({ length: 14 }, () => 0.69 + rand() * 0.42);
      for (const scale of [0.58, 0.8, 1]) {
        const ring = lobes.map((l, i) => {
          const a = (tau * i) / lobes.length;
          const tint = hue.clone().multiplyScalar((scale === 0.8 ? 1.26 : 0.92) * (0.87 + l * 0.19));
          return reef.point(
            X + radius * l * scale * cos(a),
            -0.336 - 0.021 * scale * scale,
            Z + radius * l * scale * sin(a) * 0.74,
            tint,
          );
        });
        for (let i = 0; i < ring.length; i++) {
          const k = (i + 1) % ring.length;
          if (last) reef.quad(last[i], last[k], ring[k], ring[i]);
          else reef.tri(center, ring[k], ring[i]);
        }
        last = ring;
      }
    }
    reef.finish(1);
  }
  for (const [x, z, w, d] of shoals) coralBank(x, z, w * 0.76, d * 0.72);

  // Broken double lines of surf, curling round the windward side of a shelf.
  function tide(x, z, w, d, angle, arc) {
    const surf = surface();
    for (let row = 0; row < 2; row++) {
      const steps = 2 * Math.ceil((9 * Math.max(w, d) * arc) / 2) + 12;
      let prev;
      for (let i = 0; i <= steps; i++) {
        const a = angle + (i * arc) / steps;
        const r = 1 + 0.038 * sin(7 * a) + row * 0.14;
        const X = x + w * r * cos(a),
          Z = z + d * r * sin(a);
        const s = (0.035 + 0.123 * rand()) * (0.15 + sin((i * PI) / steps)) * (row ? 0.5 : 1);
        const p = surf.point(X, -0.346 + row * 0.004, Z, row ? 0x81c8c9 : 0xe2f7df);
        surf.point(X + s * cos(a), -0.346 + row * 0.004, Z + s * sin(a), 0x73c9bf);
        if (i && (i % 2 || i === steps || rand() > (row ? 0.78 : 0.24))) surf.quad(prev, p, p + 1, prev + 1);
        if (rand() < 0.29)
          sliver(X + 0.1 * cos(a), -0.33, Z + 0.11 * sin(a), 0.04 + rand() * 0.11, 0.035, 0xc6e9da);
        prev = p;
      }
    }
    surf.finish();
  }

  // Wind-bent, folded leaves. Short ochre tufts cling to the exposed rock.
  function tuft(x, y, z, size, lush, bloom = false) {
    const g = surface();
    const hue = lush ? rand() : 0.8;
    const mid = mix(lush ? 0x27825c : 0x658966, lush ? 0x94b940 : 0xbca455, hue);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4,
        l = size * (0.48 + 0.55 * rand()),
        w = l * (lush ? 0.15 : 0.085);
      const reach = 0.25 + 0.68 * rand();
      function leaf(t, side, h, tint) {
        return g.point(
          x + l * t * (reach * cos(a) + 0.22) - side * w * sin(a),
          y + l * h,
          z + l * t * reach * sin(a) + side * w * cos(a),
          tint,
        );
      }
      const root = leaf(0.09, 0, -0.13, 0x244b3e);
      const left = leaf(0.56, -1, 0.52, mid),
        right = leaf(0.56, 1, 0.52, mid);
      const rib = leaf(0.55, 0, 0.61, mid.clone().multiplyScalar(1.32));
      const tip = leaf(1, 0, 0.99 - 0.61 * reach, mix(mid, 0xffe482, rand() * 0.52));
      g.tri(root, rib, left);
      g.tri(root, right, rib);
      g.tri(left, rib, tip);
      g.tri(rib, right, tip);
      if (bloom && i % 3 === 0) {
        const c = i % 2 ? 0xffdea1 : 0xff8553;
        g.tri(leaf(0.51, -0.6, 0.69, c), leaf(0.62, 0, 0.8, c), leaf(0.51, 0.6, 0.69, c));
      }
    }
    g.finish();
  }

  // Fractured sandstone and columnar sea stacks. A shared irregular footprint
  // carries the mineral seams through the faces and up to the chamfered rim.
  function shelf(x, z, w, d, y, base, grass = false, marine = false) {
    const g = surface(),
      count = 11;
    const tilt = (rand() - 0.5) * Math.min(0.45, (y - base) * 0.32);
    const offset = rand() * 0.5,
      lean = (rand() - 0.5) * 0.28;
    const rim = Array.from({ length: count }, (_, i) => {
      const a = (tau * i) / count + offset + rand() * 0.14;
      const r = 0.83 + 0.29 * rand();
      return [r * cos(a), r * sin(a), 0.86 + 0.24 * rand()];
    });
    const stone = weathered ? mix(0x495571, 0xb58a77, rand() * 0.8) : mix(0xb76548, 0xd18f55, rand());
    const face = marine ? mix(0x254658, 0x487a79, rand()) : stone;
    const lip = marine ? 0x6e9990 : weathered ? 0xdca66a : 0xf0ba72;
    const cap = grass ? mix(0x407a43, 0xaec952, rand()) : mix(face, lip, 0.54);
    const layers = [
      [0, 1, marine ? 0x143e54 : 0x453743],
      [0.21, 1.06, face.clone().multiplyScalar(0.48)],
    ];
    if (y - base > 1) layers.push([0.55, 0.94, face], [0.59, 0.98, mix(face, lip, 0.78)], [0.62, 0.96, face]);
    layers.push([0.86, 0.93, face], [0.96, 0.87, grass ? 0x587338 : lip], [1, 0.72, cap]);
    let last;
    for (const [t, radius, hue] of layers) {
      const ring = rim.map(([u, v, k]) =>
        g.point(
          x + w * (u * radius + lean * t),
          base + (y - base) * t + t * (tilt * u + (k - 1) * Math.min(1, y - base)),
          z + d * v * radius,
          new Color(hue).multiplyScalar(k),
        ),
      );
      if (last)
        for (let i = 0; i < count; i++) {
          const j = (i + 1) % count;
          g.quad(last[i], ring[i], ring[j], last[j]);
        }
      if (last && !marine && t > 0.45 && t < 0.94) {
        // Split the broad faces into darker vertical joints and sunlit flakes.
        for (let i = 0; i < count; i++) {
          const k = (i + 1) % count;
          const A = g.xyz(last[i]),
            B = g.xyz(last[k]),
            C = g.xyz(ring[i]),
            D = g.xyz(ring[k]);
          const f = (s, t, tint) => {
            const v = A.map((n, j) => (n * (1 - s) + B[j] * s) * (1 - t) + (C[j] * (1 - s) + D[j] * s) * t);
            return g.point(v[0] + 0.014 * (v[0] - x), v[1], v[2] + 0.014 * (v[2] - z), tint);
          };
          const dark = new Color(hue).multiplyScalar(0.57);
          const edge = new Color(hue).multiplyScalar(1.21);
          const a = f(0.14, 0.21, dark),
            b = f(0.01, 0.88, dark);
          g.tri(a, b, f(0.12, 0.68, hue));
          g.tri(b, f(0.41, 0.93, hue), f(0.72, 0.97, edge));
          g.tri(f(0.32, 0.24, hue), f(0.66, 0.62, edge), f(0.72, 0.69, hue));
        }
      }
      last = ring;
    }
    const center = g.point(x + lean * w, y + 0.035, z, new Color(cap).multiplyScalar(1.16));
    for (let i = 0; i < count; i++) g.tri(center, last[(i + 1) % count], last[i]);
    // Small limpets, sea stars and wrack collect in the splash zone.
    if (marine && w > 0.52) {
      for (let i = 0; i < 24; i++) {
        const u = rand() - 0.5,
          v = rand() - 0.5;
        const X = x + w * (u + lean),
          Z = z + d * v;
        const Y = y + tilt * u + 0.028;
        const size = i === 0 ? 0.14 : 0.02 + rand() * 0.031;
        const hue = i === 0 ? 0xf58b54 : 0xd6c99a;
        const p = g.point(X, Y + size * 0.44, Z, hue);
        for (let k = 0; k < 10; k++) {
          const a = (k * tau) / 10;
          const r = i === 0 && k % 2 ? size * 0.38 : size;
          g.point(X + r * cos(a), Y - 0.005, Z + r * sin(a), mix(hue, 0x563d34, 0.66));
        }
        for (let k = 0; k < 10; k++) g.tri(p, p + 1 + ((k + 1) % 10), p + 1 + k);
        if (i % 7 === 2) tuft(X, Y - 0.08, Z, 0.21, true);
      }
    }
    // Scatter chips and grass on the actual tilted triangles of the crown.
    for (let i = 0; i < count; i++) {
      const a = g.xyz(center),
        b = g.xyz(last[i]),
        c = g.xyz(last[(i + 1) % count]);
      const area = Math.abs((b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])) / 2;
      for (let j = 0; j < area * (grass ? 19 : 11); j++) {
        const u = Math.sqrt(rand()),
          v = rand();
        const [X, Y, Z] = a.map((n, k) => n * (1 - u) + u * ((1 - v) * b[k] + v * c[k]));
        const s = (0.024 + rand() * 0.078) * Math.min(1, w * 2);
        const tint = mix(cap, grass ? 0xe2d870 : lip, rand() * 0.57).multiplyScalar(0.56 + rand() * 0.69);
        const p = g.point(X - s, Y + 0.009, Z, tint);
        g.point(X, Y + 0.012, Z + s * 0.5, tint);
        g.point(X + s, Y + 0.012, Z, tint);
        g.point(X + s * 0.35, Y + (grass ? s * 0.71 : 0.02), Z - s * 0.47, tint.clone().multiplyScalar(1.32));
        g.quad(p, p + 1, p + 2, p + 3);
        if (grass && rand() < 0.035) tuft(X, Y - 0.03, Z, 0.38 + rand() * 0.56, true, true);
      }
    }
    g.finish();
    if (!marine && w > 0.55) {
      for (let i = 0; i < (grass ? 10 : 3); i++) {
        const u = rand() - 0.5,
          v = rand() - 0.5;
        tuft(
          x + w * (u + lean),
          y + tilt * u - 0.046,
          z + d * v,
          (0.19 + 0.42 * rand()) * Math.min(w, 1),
          grass,
          rand() < 0.21,
        );
      }
    }
  }

  function outcrop(x, z, w, d, h) {
    tide(x, z, w * 1.13, d * 1.16, -0.47, 4.6);
    shelf(x, z, w, d, h, -0.56, false, true);
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4,
        s = 0.1 + rand() * 0.26;
      shelf(
        x + 0.94 * w * cos(a),
        z + 0.94 * d * sin(a),
        s,
        s * 0.81,
        -0.34 + rand() * 0.19,
        -0.48,
        false,
        true,
      );
    }
  }

  // Birth's green wedge rises inland. Navel's broken caldera frames a pool.
  if (weathered) {
    for (const [x, z, w, d, h] of [
      [3, -6, 3, 4, 3],
      [13, -7, 3.5, 4, 2],
      [4, -3, 2.1, 2.5, 4.4],
      [12, -2, 2.3, 3, 3.4],
      [10.9, -3.6, 1.3, 1.5, 2.6],
      [5.6, -2.4, 1, 2, 2.8],
      [6, -9, 2, 1.5, 1.6],
      [9.1, -10, 1.6, 1, 0.86],
    ]) {
      tide(x, z, w * 1.1, d * 1.1, 0, tau);
      shelf(x, z, w, d, h, -0.6);
    }
    outcrop(8.8, -5.4, 0.85, 0.65, 0.16);
    outcrop(3.5, 11.6, 1.55, 1.1, 0.5);
    outcrop(5.3, 12.4, 0.67, 0.53, -0.08);
    outcrop(12.7, 14.6, 2, 1.25, 0.22);
    outcrop(7, 19, 1.15, 0.68, 0.05);
  } else {
    shelf(8, -5.8, 5.4, 5.6, 2, -0.6, true);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        shelf(8 + side * (6 - i * 0.89), -1 - i * 2, 2.7, 2.4, 2.1 + rand() * 1.4, -0.56, true);
      }
    }
    outcrop(12.5, 11.9, 1.55, 0.96, 0.14);
    outcrop(11.1, 12.6, 0.73, 0.52, -0.13);
    outcrop(3.6, 15, 1.87, 1, 0.32);
    outcrop(10.8, 19.2, 1.21, 0.61, -0.17);
  }

  for (const side of [-1, 1]) {
    shelf(8 + side * 6.3, 0.3, 5.1, 1.92, 1.24, -0.65, !weathered);
    for (let j = 0; j < 6; j++) {
      const x = 8 + side * (2.28 + j * 1.74);
      const h = weathered ? 1.5 + rand() * 2 : 1.34 + rand() * 0.82;
      shelf(x, 0.18, 1.16, 1.71, h, -0.51, !weathered);
      shelf(x + side * 0.21, 1.65, 1.14, 0.79, 0.56 + rand() * 0.64, -0.54, !weathered);
      shelf(x + side * 0.84, 2.05, 0.6, 0.45, 0.18 + rand() * 0.44, -0.33);
    }
  }
  shelf(8, -0.75, 2.05, 1.04, 2.1, -0.55, !weathered);
  // Split fronds hang over the higher, sheltered banks of Birth Island.
  function palm(x, y, z, h, lean) {
    const g = surface();
    for (let i = 0; i < 11; i++) {
      const t = i / 11;
      const trunk = sculpt(
        scene,
        new CylinderGeometry(0.095, 0.13, h / 10, 8),
        i % 2 ? 0x96603c : 0x84533a,
        x + lean * t * t,
        y + h * t,
        z,
      );
      trunk.rotation.z = -Math.atan((2 * lean * t) / h);
      shade(trunk, 0x806251, 0xffebba);
    }
    for (let j = 0; j < 14; j++) {
      const a = j * 2.4,
        l = h * (0.48 + 0.43 * rand()),
        pitch = 0.28 + rand() * 0.88;
      const hue = mix(0x146457, 0x89ae33, rand());
      function blade(t, side, tint) {
        const r = l * t,
          w = side * l * 0.15 * sin(t * PI);
        return g.point(
          x + lean + r * cos(a) - w * sin(a),
          y + h + r * (pitch - t * 0.91) - Math.abs(w) * 0.58,
          z + r * sin(a) + w * cos(a),
          tint,
        );
      }
      for (const side of [-1, 1]) {
        for (let k = 0; k < 9; k++) {
          const t = k / 10,
            m = hue.clone().multiplyScalar(0.7 + rand() * 0.44);
          const a = blade(t, 0, m),
            b = blade(t + 0.1, 0, m);
          const c = blade(t + 0.19, side, m.clone().multiplyScalar(1.23));
          const d = blade(t + 0.077, side, m);
          if (side < 0) g.quad(a, b, c, d);
          else g.quad(d, c, b, a);
        }
      }
    }
    g.finish();
  }
  if (!weathered) {
    palm(4.2, 1.7, -1.6, 2.65, 0.58);
    palm(11.55, 1.66, -2.5, 2.14, -0.48);
    palm(10.5, 1.83, -6.3, 2.6, 0.46);
  }

  // Rubble and low-growing plants bridge the last notch against the masonry.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const x = 8 + side * (1.57 + rand() * 4.5);
      const w = 0.12 + rand() * 0.42;
      shelf(x, 2.26, w, 0.23, 0.11 + rand() * 0.33, -0.42);
    }
    shelf(8 + 1.66 * side, 2.12, 0.56, 0.42, 0.54, -0.47, !weathered);
    for (let i = 0; i < 9; i++) {
      const x = 8 + side * (1.27 + rand() * 0.68);
      tuft(x, 0.035, 2.52, 0.16 + rand() * 0.38, !weathered, i % 3 === 0);
    }
  }

  function line(points, r, tint, closed = false) {
    const path = new CatmullRomCurve3(
      points.map((p) => new Vector3(...p)),
      closed,
    );
    sculpt(scene, new TubeGeometry(path, points.length * 2, r, 6, closed), tint, 0, 0, 0);
  }
  function tackle(side) {
    const X = (u) => 8 + side * u;
    // A slack hauling line runs from the bitt to a timber fender.
    const hemp = weathered ? 0xd4b98b : 0xe7bf81;
    line(
      [
        [X(3.13), 0.21, 4],
        [X(3.22), 0.17, 4.3],
        [X(3.19), 0.147, 4.77],
        [X(3.18), 0.24, 5.26],
        [X(3.2), 0.19, 5.53],
        [X(3.2), -0.16, 5.68],
      ],
      0.034,
      hemp,
    );
    const pile = (y, r, h, c) => sculpt(scene, new CylinderGeometry(r, r * 0.96, h, 12), c, X(3.2), y, 5.49);
    shade(pile(-0.06, 0.145, 0.88, oak), 0x263844, 0xffda9b);
    pile(0.32, 0.157, 0.07, iron);
    pile(0.385, 0.105, 0.015, brass);
    for (let i = 0; i < 3; i++) pile(0.17 + i * 0.05, 0.154, 0.043, hemp);
    // Coiled spare warp and its loose tail stay outside the boarding lane.
    const points = [];
    for (let i = 0; i <= 56; i++) {
      const a = (i * tau) / 16,
        r = 0.083 + 0.0039 * i;
      points.push([X(2.35 + r * cos(a)), 0.141 + 0.006 * cos(a * 2), 4.96 + r * 0.89 * sin(a)]);
    }
    points.push([X(2.1), 0.142, 4.61], [X(2.46), 0.14, 4.55], [X(2.85), 0.14, 4.71]);
    line(points, 0.029, hemp);
    if (side === (weathered ? 1 : -1)) {
      // A second smaller coil, partly tucked under the loose end.
      const coil = [];
      for (let i = 0; i < 40; i++) {
        const a = (i * tau) / 14,
          r = 0.052 + 0.003 * i;
        coil.push([X(2.8 + r * cos(a)), 0.138, 5.17 + r * sin(a)]);
      }
      line(coil, 0.022, 0xbd915e);
    }
    for (let i = 0; i < 2; i++) {
      line(
        [
          [X(2.49), 0.13, 5.04],
          [X(2.54), 0.19, 5.07],
          [X(2.61), 0.18, 5.09],
          [X(2.64), 0.13, 5.13],
        ].map(([x, y, z]) => [x, y, z + 0.044 * i]),
        0.018,
        oak,
      );
    }
    tide(X(3.22), 5.49, 0.61, 0.36, 0.04, PI - 0.1);
    tide(X(5.7), 4.41, 1.82, 0.39, 0.12, PI - 0.25);
  }
  tackle(-1);
  tackle(1);

  function bollard(x, z) {
    const ring = (y, r, h, tint, open = false) =>
      sculpt(scene, new CylinderGeometry(r, r, h, 9, 1, open), tint, x, y, z);
    shade(ring(-0.04, 0.166, 0.9, oak, true), 0x241e21, 0xffebca).name = "mooring";
    ring(0.041, 0.19, 0.082, iron);
    ring(0.41, 0.19, 0.064, iron);
    ring(0.447, 0.135, 0.015, brass);
    sliver(x, 0.457, z, 0.191, 0.02, oak, 0.04);
    const turns = weathered ? 2 : 3;
    for (let i = 0; i < turns; i++) {
      const rope = ring(0.16 + i * 0.051, 0.185, 0.049, 0xffffff, i > 0 && i < turns - 1);
      shade(rope, 0x886342, weathered ? 0xd8c4a0 : 0xf4d49a);
      rope.rotation.z = (at(x + 1, z) === "pier" ? 1 : -1) * 0.09;
    }
  }

  function facing(mid, z, span) {
    const cap = weathered ? 0x979997 : 0xbfa987;
    shade(box(mid, -0.23, z, span, 0.52, 1, 0xffffff), 0x123e47, 0x746659);
    // Raked joints and a bevel on the exposed lip of the coping.
    const count = Math.ceil(span / 1.4),
      step = span / count;
    for (let i = 0; i < count; i++) {
      const x = mid - span / 2 + (i + 0.5) * step;
      const slab = box(x, 0.055, z, step - 0.022, 0.1, 0.94, cap);
      for (let j = 0; j < 19; j++) {
        const color = new Color(cap).multiplyScalar(0.53 + rand() * 0.69);
        sliver(
          x + (rand() - 0.5) * (step - 0.17),
          0.11,
          z + (rand() - 0.52) * 0.79,
          0.04 + 0.22 * rand(),
          0.015 + 0.04 * rand(),
          color,
        );
      }
      const p = slab.geometry.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const right = p.getX(j) > 0,
          joint = right ? i + 1 : i;
        if (joint && joint < count) p.setX(j, p.getX(j) + (joint % 2 ? 0.12 : -0.12) * p.getZ(j));
        if (p.getZ(j) > 0 && p.getY(j) > 0) p.setZ(j, 0.423);
      }
      slab.geometry.computeVertexNormals();
      shade(slab, 0x807b72, i % 2 ? 0xe1e4df : 0xfff6e6);
    }
    box(mid, -0.14, z + 0.5, span, 0.105, 0.09, oak);
    // Knee timbers tie the short returns back to the rubbing strake.
    if (span <= 2) {
      const side = at(mid + (span + 1) / 2, z) === "landing" ? 1 : -1;
      for (const sign of [-1, 1]) {
        const x = mid + sign * span * 0.33;
        box(x, -0.138, z + 0.535, 0.134, 0.51, 0.11, iron);
        box(x, 0.107, z + 0.343, 0.134, 0.02, 0.32, iron);
        sliver(x, 0.12, z + 0.26, 0.069, 0.069, brass);
        sliver(x, -0.138, z + 0.593, 0.079, 0.079, brass).rotation.x = Math.PI / 2;
        if (weathered || sign === side)
          box(x - sign * 0.23, -0.19, z + 0.507, 0.51, 0.086, 0.08, oak).rotation.z = sign * 0.61;
      }
    }
    sliver(mid, -0.348, z + 0.58, span * 0.96, 0.14, 0x407f80, -0.13 * span);
    sliver(mid + span * 0.12, -0.343, z + 0.644, span * 0.51, 0.04, 0x91cbc0);
  }

  function feature(x, z) {
    const i = z * width + x,
      role = kinds[i];
    if (reserved.has(i)) {
      if (wet(role)) return "quiet";
      if (!["pier", "quay", "landing", "passage"].includes(role)) return "passage";
    }
    if (
      role === "corner" &&
      cells[i].collision &&
      at(x, z - 1) === "quay" &&
      at(x, z + 1) === "facing" &&
      [x - 1, x + 1].some(
        (side) => at(side, z) === "pier" && cells[z * width + side].elevation === cells[i].elevation,
      )
    )
      return "post";
    if (role === "reef" && (!cells[i].collision || !wet(at(x, z - 1)))) return "quiet";
    return role;
  }

  for (let z = 0; z < height; z++) {
    for (let left = 0, end; left < width; left = end) {
      const kind = feature(left, z),
        level = cells[z * width + left].elevation;
      end = left + 1;
      while (end < width && feature(end, z) === kind && cells[z * width + end].elevation === level) end++;
      const span = end - left,
        mid = (left + end - 1) / 2;
      if (wet(kind) || kind === "quiet") {
        const foam = kind === "wash";
        if (kind === "quiet") continue;
        for (let x = left; x < end; x++) {
          const phase = rand() * 23;
          if (phase < (foam ? 14 : 3)) {
            const offset = ((phase % 5) - 2) * 0.13;
            const length = 0.19 + 0.047 * phase;
            sliver(x, -0.344, z + offset, length, 0.033, foam ? 0xa2ded0 : 0x68b7bc, length * 0.26);
            sliver(x + 0.18, -0.344, z + offset + 0.054, length * 0.49, 0.019, 0x85c7bf);
          }
        }
      } else if (kind === "reef" || kind === "ridge" || kind === "wall") {
        continue;
      } else if (kind === "lintel" || kind === "jamb") {
        const header = kind === "lintel";
        shade(
          box(mid, 0.53, header ? z : z - 0.055, span, 1.96, header ? 1 : 0.89, 0xffffff),
          0x172e38,
          header ? 0x283f4a : weathered ? 0x82817b : 0x987e60,
        );
        const crown = weathered ? 0x999d9c : 0xb9ac8a;
        shade(box(mid, 1.56, z, span, 0.12, 1.02, crown), 0x786552, 0xfff7da);
        if (header) {
          // Recessed timber lintel with a stepped drip cap and a brass key.
          for (let i = 0; i < 4; i++) {
            const y = 1.65 + (i === 1 || i === 2 ? 0.055 : 0);
            box(mid, y, z - 0.36 + i * 0.24, 1.73, 0.115, 0.226, i % 2 ? oak : 0x985f3d);
            for (let j = 0; j < 8; j++)
              sliver(
                mid + (rand() - 0.5) * 1.3,
                y + 0.062,
                z - 0.36 + i * 0.24 + (rand() - 0.5) * 0.18,
                0.09 + rand() * 0.26,
                0.014,
                j % 2 ? 0x673e30 : 0xc88b57,
              );
          }
          box(mid, 1.643, z + 0.48, 1.82, 0.134, 0.115, iron);
          box(mid, 1.696, z + 0.534, 1.74, 0.038, 0.04, brass);
          for (const sign of [-1, 1]) {
            if (!weathered) {
              const key = box(mid + sign * 0.106, 1.77, z, 0.065, 0.05, 0.52, brass);
              key.rotation.y = sign * 0.45;
            }
            box(mid + sign * 0.66, 1.767, z, 0.075, 0.046, 0.94, iron);
            for (const t of [-1, 1]) sliver(mid + sign * 0.66, 1.795, z + 0.34 * t, 0.052, 0.052, brass);
          }
          if (weathered) {
            // Concentric fittings echo the enclosing ring of sea stacks.
            for (const r of [0.12, 0.235])
              sculpt(scene, new TorusGeometry(r, 0.029, 6, 24), brass, mid, 1.77, z).rotation.x = PI / 2;
          } else {
            box(mid, 1.77, z + 0.226, 0.47, 0.05, 0.068, brass);
          }
          box(mid, 1.28, z + 0.51, span, 0.18, 0.12, oak);
          for (const side of [-1, 1]) {
            const x = mid + side * span * 0.32;
            box(x, 1.623, z, 0.134, 0.026, 1.014, iron);
            for (const end of [-1, 1]) sliver(x, 1.639, z + end * 0.36, 0.076, 0.076, brass);
          }
        } else {
          const side = at(mid + 1, z) === "passage" ? 1 : -1;
          box(mid, 0.054, z + 0.43, 1, 0.118, 0.14, 0x354344);
          const stile = mid + side * 0.345;
          box(stile, 0.647, z + 0.4, 0.195, 1.31, 0.11, oak);
          box(mid, 0.87, z + 0.37, 0.16, 0.27, 0.14, iron);
          box(mid + side * 0.18, 0.87, z + 0.45, 0.52, 0.099, 0.056, iron);
          for (const x of [mid, stile])
            sliver(x, 0.87, z + 0.482, 0.083, 0.083, brass).rotation.x = Math.PI / 2;
          box(mid, 1.38, z + 0.4, 0.98, 0.17, 0.13, oak);
          const lid = box(mid, 1.65, z, 0.92, 0.08, 0.92, crown);
          const p = lid.geometry.attributes.position;
          for (let i = 0; i < p.count; i++) {
            if (p.getY(i) > 0) p.setXYZ(i, p.getX(i) * 0.78, p.getY(i), p.getZ(i) * 0.78);
          }
          lid.geometry.computeVertexNormals();
          shade(lid, 0xada99b, 0xfff8ec);
          for (const t of [-1, 1]) {
            box(mid, 1.693, z + t * 0.29, 0.59, 0.018, 0.021, brass);
            box(mid + t * 0.29, 1.693, z, 0.021, 0.018, 0.59, brass);
          }
          box(mid, 0.418, z + 0.4, 0.92, 0.034, 0.048, iron);
          for (let i = 0; i < 14; i++)
            sliver(
              mid + (rand() - 0.5) * 0.53,
              1.696,
              z + (rand() - 0.5) * 0.51,
              0.053 + rand() * 0.12,
              0.029,
              new Color(crown).multiplyScalar(0.6 + rand() * 0.62),
            );
          box(stile, 0.15, z + 0.41, 0.24, 0.3, 0.14, iron);
        }
      } else if (kind === "facing") {
        facing(mid, z, span);
      } else {
        const low = kind === "landing" && at(left, z - 1) === "landing";
        const top = low ? -0.16 : 0;
        box(mid, top - 0.28, z, span, 0.47, 1, 0x65493b);
        const planks = weathered
          ? [0xaf8467, 0xc19776, 0xb98d6f, 0xc6a483, 0xb78c69]
          : [0xc38b5c, 0xd6a473, 0xcf9665, 0xdba975, 0xc99160];
        for (let row = 0; row < 4; row++) {
          const line = z * 4 + row;
          for (let start = left; start < end;) {
            const cut = 2.4 + ((line * 7 + Math.floor(start)) % 9) * 0.27;
            const length = end - start < cut + 0.6 ? end - start : cut;
            const x = start + (length - 1) / 2,
              depth = z - 0.375 + row / 4;
            const index = (line + Math.floor(start)) % planks.length;
            const tint = planks[index];
            const board = box(x, top - 0.025, depth, length - 0.016, 0.05, 0.237, tint);
            const { position, normal } = board.geometry.attributes,
              colors = [];
            for (let j = 0; j < position.count; j++) {
              const value = normal.getY(j) > 0 ? (position.getZ(j) > 0 ? 0.78 : 1.09) : 0.48;
              colors.push(value, value, value);
            }
            // The underside is buried in the deck beam.
            board.geometry.setIndex(
              Array.from(board.geometry.index.array).filter((j) => normal.getY(j) >= 0),
            );
            board.geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
            board.material.vertexColors = true;
            // Keep event boards bare even after the archive rounds vertex heights.
            const clear = openings.every(
              (event) => event.z !== z || Math.abs(event.x - x) >= (length + 1) / 2,
            );
            if (!clear && kind === "landing") {
              for (const sign of [-1, 1]) {
                sliver(x + sign * 1.36, top + 0.006, depth, 0.05, 0.049, iron);
                for (let i = 0; i < 4; i++)
                  sliver(
                    x + sign * (0.78 + rand() * 0.43),
                    top + 0.004,
                    depth + (rand() - 0.5) * 0.2,
                    0.27 + rand() * 0.28,
                    0.015,
                    new Color(tint).multiplyScalar(0.72),
                  );
              }
            }
            if (clear) {
              for (let k = 0; k < 8; k++) {
                const u = rand() - 0.5;
                const len = length * (1 - 2 * Math.abs(u)) * (0.15 + rand() * 0.73);
                const shade = new Color(tint).multiplyScalar(0.58 + rand() * 0.85);
                sliver(
                  x + u * length,
                  top + 0.005,
                  depth + 0.19 * (rand() - 0.5),
                  len,
                  0.006 + 0.018 * rand(),
                  shade,
                  len * 0.25,
                );
              }
              for (const sign of [-1, 1])
                sliver(x + sign * (length / 2 - 0.083), top + 0.002, depth, 0.048, 0.051, 0x614738);
              if (length > 1.2)
                sliver(
                  x,
                  top + 0.002,
                  depth + (index - 2) * 0.026,
                  length * 0.66,
                  0.022,
                  new Color(tint).multiplyScalar(index % 2 ? 0.63 : 1.16),
                  length * 0.13,
                );
            }
            start += length;
          }
        }
        if (kind === "post") bollard(mid, z);
      }
    }
  }
}
