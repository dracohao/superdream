import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  OctahedronGeometry,
  PlaneGeometry,
  RingGeometry,
} from "three";
import { sculpt } from "../../brush/brush.mjs";

const cedar = 0x903f30,
  heart = 0x562938,
  honey = 0xca7041,
  gold = 0xeeb65b;
const lead = 0x283450,
  jade = 0x338684,
  pearl = 0xffe29a;
const palace = (n) => "BattlePalace/" + n;
const pool = new Set([368, 384, 385, 393, 400, 402, 408, 410].map((n) => "General/" + n));

export function paint(r, scene) {
  const garden = r.border.every((c) => c.key === "General/35");
  if (!garden && !r.border.every((c) => c.key === "Building/1")) throw Error("Unknown BattlePalace border");
  scene.userData.indoor = true;
  const at = (x, z) => (x >= 0 && x < r.width ? r.cells[z * r.width + x] : undefined);
  const reserved = new Set([...r.actors, ...r.exits].map(({ x, z }) => at(x, z)));
  const solid = (c) => c?.collision === 1 && !reserved.has(c);
  const is = (c, n, layer = 0, behavior = 0) =>
    c?.key === palace(n) && c.layer === layer && c.behavior === behavior;

  function slab(x, z, w, d, color, y = 0) {
    const plane = new PlaneGeometry(w, d, Math.ceil(w / 3), Math.ceil(d / 3));
    return sculpt(scene, plane.rotateX(-Math.PI / 2), color, x, y, z, 1);
  }
  function block(x, z, bottom, w, h, d, color) {
    return sculpt(scene, new BoxGeometry(w, h, d, Math.ceil(w / 3)), color, x, bottom + h / 2, z);
  }
  function ring(x, z, radius, width, y, color, segments = 32) {
    const geo = new RingGeometry(radius - width, radius, segments);
    return sculpt(scene, geo.rotateX(-Math.PI / 2), color, x, y, z, 1);
  }

  function stain(geo, shade) {
    const p = geo.attributes.position,
      colors = [];
    for (let i = 0; i < p.count; ++i)
      colors.push(...new Color(shade(p.getY(i), p.getZ(i), geo.attributes.normal.getY(i))).toArray());
    geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
    return geo;
  }

  // The collars close the open ends of the timber. Keep the cut faces
  // of the cap visible from above, with a darker lacquered centre.
  function post(x, z, h, jamb = false) {
    function turn(y, low, high, height, shade, open = false) {
      const geo = new CylinderGeometry(high, low, height, 8, 1, open).rotateY(Math.PI / 8);
      stain(geo, shade);
      sculpt(scene, geo, 0xffffff, x, y + height / 2, z);
    }
    turn(0, 0.45, 0.43, 0.16, () => heart, true);
    turn(0.16, 0.43, 0.315, 0.16, (y) => (y > 0 ? honey : 0x924432), true);
    turn(0.32, 0.335, 0.31, 0.085, (y) => (y > 0 ? gold : 0xb76a35));
    turn(0.405, 0.27, 0.24, h - 0.8, (y) => (y > 0 ? 0xb64c32 : 0x632633), true);
    turn(h - 0.395, 0.27, 0.305, 0.075, (y) => (y > 0 ? pearl : gold));
    turn(h - 0.32, 0.305, 0.44, 0.21, (y) => (y > 0 ? heart : cedar), true);
    turn(h - 0.11, 0.44, 0.34, 0.11, (y, z, ny) => {
      if (ny === 1) return jamb ? 0x286664 : 0x793534;
      return y < 0 ? 0xaf5c2c : jamb ? pearl : gold;
    });

    if (jamb) {
      // A chased brass drop set directly into the forward facet.
      const drop = new OctahedronGeometry(1).scale(0.145, 0.44, 0.075);
      stain(drop, (y) => (y > 0 ? pearl : y < 0 ? 0xb85e2d : gold));
      sculpt(scene, drop, 0xffffff, x, h - 0.96, z + 0.224);
      sculpt(scene, new OctahedronGeometry(1).scale(0.088, 0.19, 0.065), jade, x, h - 0.96, z + 0.27);
    }
  }

  // Lead channels separate the panes. The central lozenge is
  // mounted on the south face so the inlay reads from the field camera.
  function bay(x, z, w, accent) {
    block(x, z, 0, w, 0.45, 0.75, heart);
    block(x, z, 0.38, w, 0.09, 0.8, gold);
    const pitch = (w - 0.16) / 5;
    for (let i = -2; i <= 2; ++i) {
      const u = x + i * pitch,
        tier = Math.abs(i);
      // Cut the rail, lead and enamel to the same shallow swept shoulders.
      function panel(bottom, depth, offset, width, shade, front = 0) {
        const geo = new BoxGeometry(width, 1, depth);
        const p = geo.attributes.position;
        for (let j = 0; j < p.count; ++j) {
          const t = Math.max(0, Math.abs(i + p.getX(j) / pitch) - 0.5);
          const crest = 2.23 - 0.43 * t + 0.055 * t * t;
          p.setY(j, p.getY(j) > 0 ? crest + offset : (bottom ?? crest));
        }
        geo.computeVertexNormals();
        sculpt(scene, stain(geo, shade), 0xffffff, u, 0, z + front);
      }
      panel(0.47, 0.42, 0, pitch, () => lead);
      panel(
        0.55,
        0.05,
        -0.075,
        pitch - 0.055,
        (y) => (y < 0.6 ? 0x284459 : [accent, 0x59baba, 0x40639b][tier]),
        0.22,
      );
      panel(null, 0.56, 0.08, pitch, (y, v) => (v > 0 ? gold : 0xb66a36));
    }
    block(x, z + 0.28, 1.08, 0.38, 0.38, 0.06, pearl).rotation.z = Math.PI / 4;
    block(x, z + 0.32, 1.17, 0.2, 0.2, 0.04, cedar).rotation.z = Math.PI / 4;
  }

  function surface(c) {
    if (garden && pool.has(c.key) && c.behavior === 21 && c.layer === 1)
      return c.elevation === 3 ? 0x378e98 : 0x296e89;
    if (garden && (c.key === "General/4" || c.key === "General/13")) return 0x74a177;
    if (!c.key.startsWith("BattlePalace/")) throw Error("Unsupported " + c.key);
    const n = Number(c.key.split("/")[1]);
    if (n >= 600 && n <= 638 && (n - 600) % 8 < 7) return 0xe2bb82;
    if ([563, 565, 569, 571, 572, 573, 519, 527, 520].includes(n)) return cedar;
    if ([516, 517, 537, 680, 681, 682, 683, 684, 685].includes(n)) return 0xad4540;
    if (n === 550) return jade;
    if (c.collision || (n >= 521 && n <= 526)) return 0x754037;
    return garden ? 0xdeb889 : 0xe8c999;
  }

  // Merge floor courses and furniture independently. Never extend a
  // solid across a gap, a different elevation, or an event footprint.
  function runs(z, classify, draw) {
    for (let x = 0; x < r.width;) {
      const c = at(x, z),
        kind = classify(c);
      let end = x + 1;
      while (end < r.width && at(end, z).elevation === c.elevation && classify(at(end, z)) === kind) ++end;
      if (kind) draw((x + end - 1) / 2, end - x, kind);
      x = end;
    }
  }
  const counter = (c) =>
    solid(c) && is(c, 526) && c.elevation === 3
      ? "sill"
      : !garden &&
          solid(c) &&
          [654, 553, 554, 648, 649, 650, 544, 545, 576, 577, 662].some((n) => is(c, n, n === 654 ? 0 : 1))
        ? "desk"
        : null;

  for (let z = 0; z < r.height; z++) {
    runs(z, surface, (x, w, color) => {
      slab(x, z, w, 1, color);
      if (w >= 2 && pool.has(at(x - (w - 1) / 2, z).key)) {
        const u = x + ((z % 3) - 1) * w * 0.18;
        slab(u, z - 0.12, 0.71, 0.04, 0x79c4bd, 0.009);
        slab(u + 0.23, z + 0.05, 0.35, 0.03, 0xa4d6c6, 0.009);
      }
    });
    runs(z, counter, (x, w, kind) => {
      if (kind === "sill" && w > 1) return bay(x, z, w, jade);
      block(x, z, 0, w - 0.04, 0.57, 0.76, cedar);
      block(x, z, 0.1, w - 0.04, 0.08, 0.8, heart);
      block(x, z, 0.57, w - 0.02, 0.055, 0.86, gold);
      // Plane back the upper edge of the counter above its brass stringer.
      const lip = new BoxGeometry(w, 0.13, 0.94, Math.ceil(w / 3), 2);
      const p = lip.attributes.position;
      for (let i = 0; i < p.count; ++i) {
        if (p.getY(i) <= 0) continue;
        p.setX(i, (p.getX(i) * (w - 0.11)) / w);
        p.setZ(i, (p.getZ(i) * 0.83) / 0.94);
      }
      lip.computeVertexNormals();
      stain(lip, (y) => (y > 0 ? 0xe49a56 : y < 0 ? heart : honey));
      sculpt(scene, lip, 0xffffff, x, 0.69, z);
      if (w >= 2) block(x, z + 0.4, 0.23, 0.22, 0.22, 0.05, gold).rotation.z = Math.PI / 4;
    });
    for (let x = 0; x < r.width; x++) {
      const c = at(x, z),
        north = at(x, z - 1);
      if (solid(c) && c.elevation === 3 && is(c, 525, 1) && is(north, 525, 1) && !is(at(x, z + 1), 525, 1))
        post(x, z, 2.45);
      if (
        is(c, 537, 0, 105) &&
        !c.collision &&
        c.elevation === 3 &&
        is(north, 529) &&
        [-1, 1].every((s) => {
          const jamb = at(x + s, z);
          return (
            solid(jamb) &&
            jamb.elevation === c.elevation &&
            is(jamb, 537 + s) &&
            is(at(x + s, z - 1), 529 + s)
          );
        })
      ) {
        for (const s of [-1, 1]) post(x + s, z, 2.12, true);
        slab(x, z + 0.36, 0.96, 0.07, gold, 0.01);
      }
      if (!garden && (is(c, 548, 1, 131) || is(c, 660, 1))) {
        const base = is(c, 660, 1) ? 660 : 548;
        if (
          [-1, 0, 1].every((s) => {
            const foot = at(x + s, z);
            return (
              solid(foot) &&
              foot.elevation === c.elevation &&
              is(foot, base + s, 1, !s && base === 548 ? 131 : 0) &&
              is(at(x + s, z - 1), base - 8 + s)
            );
          })
        )
          bay(x, z, 3, base === 660 ? 0xb14a62 : 0xce803f);
      }
      if (garden && is(c, 591, 1) && solid(c) && c.elevation === 3 && is(north, 583) && is(at(x, z - 2), 575))
        post(x, z, 1.8);
      if (
        garden &&
        (is(c, 592) || is(c, 594)) &&
        solid(c) &&
        is(north, is(c, 592) ? 584 : 586) &&
        is(at(x + (is(c, 592) ? 1 : -1), z), 593)
      )
        post(x, z, 2.12, true);
      if (garden && is(c, 565) && !is(north, 565)) {
        // Follow both inner edges of the processional walk as one paired inlay.
        let east = x + 1;
        while (is(at(east, z), 513)) ++east;
        let end = z;
        while (
          is(at(x, end), 565) &&
          is(at(east, end), 563) &&
          at(x, end).elevation === c.elevation &&
          at(east, end).elevation === c.elevation
        )
          ++end;
        if (end > z && east > x + 1) {
          for (const edge of [x + 0.34, east - 0.34])
            slab(edge, (z + end - 1) / 2, 0.085, end - z, gold, 0.009);
        }
      }
      if (
        garden &&
        is(c, 619) &&
        solid(c) &&
        c.elevation === 0 &&
        is(at(x - 1, z), 618) &&
        is(at(x + 1, z), 620) &&
        is(north, 611) &&
        is(at(x, z + 1), 627)
      ) {
        ring(x, z, 2.24, 0.16, 0.009, cedar);
        ring(x, z, 2.02, 0.045, 0.009, gold);
        ring(x, z, 0.88, 0.24, 0.009, jade, 8);
        ring(x, z, 0.53, 0.16, 0.009, cedar, 4);
      }
    }
  }
}
