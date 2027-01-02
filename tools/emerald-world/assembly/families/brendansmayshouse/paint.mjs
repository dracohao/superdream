import { BoxGeometry, CylinderGeometry, PlaneGeometry } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { sculpt } from "../../brush/brush.mjs";

const oak = 0xb56a43,
  walnut = 0x754739,
  honey = 0xe7a664,
  linen = 0xffe7bb;
const ink = 0x384659,
  sea = 0x518e93,
  rose = 0xc76153,
  brass = 0xffc963;
const house = (n) => "BrendansMaysHouse/" + n;

export function paint({ width, height, cells, actors, exits, border }, scene) {
  scene.userData.indoor = true;
  const at = (x, z) => x >= 0 && x < width && cells[z * width + x];
  const is = (x, z, n) => at(x, z)?.key === house(n);
  const reserved = new Set([...actors, ...exits].map((p) => p.x + "," + p.z));
  const solid = (x, z) => at(x, z)?.collision === 1 && at(x, z).elevation === 0 && !reserved.has(x + "," + z);
  const block = (color, x, y, z, w, h, d, r = 0) =>
    sculpt(scene, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new BoxGeometry(w, h, d), color, x, y, z);
  function surface(color, x, z, w, d, y = 0) {
    return sculpt(
      scene,
      new PlaneGeometry(w, d, Math.ceil(w), Math.ceil(d)).rotateX(-Math.PI / 2),
      color,
      x,
      y,
      z,
      1,
    );
  }

  // Continuous maple boards. Break joints at different lengths, independent of cells.
  const mid = (width - 1) / 2;
  surface(0xa2674b, mid, (height - 1) / 2, width, height, -0.009);
  const boards = [0xe7ac76, 0xeeb981, 0xeab17a, 0xe4a875, 0xf0bb87];
  for (let i = 0; i < height * 2; i++) {
    for (let a = 0, j = 0; a < width; j++) {
      const joint = a + (j ? 3.65 : 1.1 + ((i * 1.47) % 3.2));
      const b = joint > width - 0.4 ? width : joint;
      surface(boards[(i * 3 + j * 2) % boards.length], (a + b - 1) / 2, i / 2 - 0.25, b - a - 0.012, 0.488);
      a = b;
    }
  }

  // Put the shell just behind the event grid, including the decoration slots.
  if (border.every((c) => c.key === house(543))) {
    block(0xffdbad, mid, 1.17, -0.59, width, 2.34, 0.18);
    block(oak, mid, 0.39, -0.47, width, 0.78, 0.07);
    block(honey, mid, 0.8, -0.43, width, 0.09, 0.12);
    block(walnut, mid, 2.32, -0.53, width, 0.12, 0.3);
    for (const x of [-0.55, width - 0.45]) {
      block(oak, x, 0.18, (height - 1) / 2, 0.1, 0.36, height);
      block(honey, x, 0.38, (height - 1) / 2, 0.11, 0.05, height);
    }
  }

  function rug(x, z, w, d, tint) {
    surface(tint, x, z, w - 0.08, d - 0.08, 0.012).name = "rug";
    surface(linen, x, z, w - 0.35, d - 0.35, 0.017);
    surface(tint, x, z, w - 0.46, d - 0.46, 0.022);
    surface(tint === sea ? 0x77afac : 0xe78669, x, z, w - 0.76, d - 0.76, 0.027);
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        surface(linen, x + s * (w / 2 - 0.42), z + t * (d / 2 - 0.42), 0.19, 0.19, 0.032).rotation.y =
          Math.PI / 4;
  }

  function desk(x, z, side) {
    block(walnut, x, 0.36, z - 0.12, 0.82, 0.72, 0.63);
    block(honey, x, 0.74, z - 0.1, 0.98, 0.1, 0.79, 0.035).name = "desk";
    block(ink, x, 0.48, z + 0.2, 0.68, 0.26, 0.03);
    block(linen, x, 0.48, z + 0.22, 0.56, 0.06, 0.025);
    block(ink, x, 1.11, z - 0.24, 0.71, 0.61, 0.35, 0.065);
    block(0x99e1d4, x, 1.14, z - 0.058, 0.55, 0.39, 0.03, 0.014);
    block(linen, x, 0.82, z + 0.13, 0.61, 0.055, 0.2, 0.02);
    block(brass, x + side * 0.24, 0.89, z - 0.05, 0.055, 0.035, 0.02);
    // Turn the clock face toward the room.
    for (const [radius, color, depth] of [
      [0.32, walnut, 0],
      [0.26, linen, 0.06],
    ])
      sculpt(
        scene,
        new CylinderGeometry(radius, radius, 0.07, 24).rotateX(Math.PI / 2),
        color,
        x,
        1.83,
        z - 1.42 + depth,
      );
    block(ink, x, 1.91, z - 1.31, 0.03, 0.17, 0.02);
    block(ink, x + 0.06, 1.83, z - 1.31, 0.14, 0.03, 0.02);
  }

  function stairs(x, z, down) {
    // Only flat tread markings cross the warp. Rails sit in the flanking cells.
    surface(walnut, x, z, 0.99, 0.99, 0.011).name = "stairs";
    for (let i = 0; i < 4; i++) surface(down ? honey : oak, x, z + 0.38 - i * 0.24, 0.94, 0.17, 0.019);
    if (solid(x, z - 1)) {
      for (let i = 0; i < 4; i++)
        block(i % 2 ? honey : oak, x, 0.09 * (i + 1), z - 0.62 - i * 0.24, 0.98, 0.18 * (i + 1), 0.24);
    }
    for (const s of [-1, 1])
      if (solid(x + s, z)) {
        block(oak, x + s * 0.65, 0.42, z - 0.32, 0.17, 0.84, 1.43);
        block(honey, x + s * 0.65, 0.89, z - 0.32, 0.21, 0.12, 1.46, 0.045);
        block(walnut, x + s * 0.65, 0.5, z + 0.31, 0.25, 1, 0.25);
        block(brass, x + s * 0.65, 1.03, z + 0.31, 0.28, 0.12, 0.28, 0.05);
      }
  }

  function cabinet(x, z, w) {
    block(oak, x, 0.55, z - 0.2, w - 0.06, 1.1, 0.55);
    block(honey, x, 1.12, z - 0.2, w, 0.09, 0.63, 0.03);
    for (let i = 0; i < w; i++) {
      const u = x - (w - 1) / 2 + i;
      block(walnut, u, 0.57, z + 0.084, 0.91, 0.92, 0.035);
      block(0xd98d56, u, 0.57, z + 0.11, 0.81, 0.82, 0.035);
      block(brass, u + 0.27, 0.69, z + 0.15, 0.09, 0.09, 0.07, 0.03);
    }
  }

  function table(x, z, w, d) {
    for (const s of [-1, 1])
      for (const t of [-1, 1])
        block(walnut, x + s * (w / 2 - 0.23), 0.36, z + t * (d / 2 - 0.23), 0.15, 0.72, 0.15);
    block(oak, x, 0.72, z, w - 0.06, 0.18, d - 0.06, 0.07).name = "table";
    block(linen, x, 0.82, z, 0.55, 0.03, d - 0.14);
    sculpt(scene, new CylinderGeometry(0.34, 0.2, 0.18, 16), sea, x, 0.92, z);
    for (const [dx, dz, tint] of [
      [-0.14, 0, rose],
      [0.13, 0.06, brass],
      [0.05, -0.14, 0x95ba66],
    ])
      block(tint, x + dx, 1.06, z + dz, 0.23, 0.23, 0.23, 0.11);
  }

  for (let z = 0; z < height; z++)
    for (let x = 0; x < width; x++) {
      const c = at(x, z);
      const key = (n) => is(x, z, n);
      if (
        c.behavior === 96 &&
        !c.collision &&
        !c.elevation &&
        ((key(532) && is(x, z - 1, 524)) || (key(529) && is(x, z - 1, 521)))
      )
        stairs(x, z, key(532));
      if (key(514) && c.behavior === 101 && is(x + 1, z, 515) && at(x + 1, z).behavior === 101) {
        surface(rose, x + 0.5, z, 1.96, 0.95, 0.012).name = "threshold";
        for (const s of [-1, 1]) surface(linen, x + 0.5, z + s * 0.32, 1.86, 0.05, 0.018);
      }

      // Follow the woven edge to its opposite corner, including the dining inset.
      if ((key(664) || key(667) || key(688)) && !c.collision) {
        const blue = key(664),
          dining = key(688);
        let end = x + 1,
          bottom = z + 1;
        while (is(end, z, blue ? 665 : 668) || (dining && [696, 691, 689, 690].some((n) => is(end, z, n))))
          end++;
        while (is(x, bottom, blue ? 672 : 675) && at(x, bottom).elevation === c.elevation) bottom++;
        if (
          is(end, z, dining ? 699 : blue ? 666 : 669) &&
          is(x, bottom, blue ? 680 : 683) &&
          is(end, bottom, blue ? 682 : 685) &&
          at(end, bottom).elevation === c.elevation
        )
          rug((x + end) / 2, (z + bottom) / 2, end - x + 1, bottom - z + 1, blue ? sea : rose);
      }

      // A high window over the paired panels, behind even the reserved actor slots.
      if (
        ((key(602) && is(x + 1, z, 603)) || (key(600) && is(x + 1, z, 601))) &&
        c.collision &&
        at(x + 1, z).collision &&
        at(x, z - 1)?.collision
      ) {
        const u = x + 0.5,
          back = z - 1.45;
        block(oak, u, 1.55, back, 1.8, 1.29, 0.1);
        block(0xabe0e2, u, 1.56, back + 0.06, 1.59, 1.06, 0.04);
        block(linen, u, 1.56, back + 0.09, 0.06, 1.06, 0.04);
        block(linen, u, 1.67, back + 0.09, 1.59, 0.06, 0.04);
        block(honey, u, 0.94, back + 0.07, 1.94, 0.1, 0.09, 0.03);
        for (const s of [-1, 1]) {
          block(sea, u + s * 0.79, 1.63, back + 0.08, 0.26, 1.25, 0.068, 0.06);
          block(brass, u + s * 0.79, 1.37, back + 0.093, 0.27, 0.09, 0.062);
        }
      }
      if (
        c.collision &&
        !c.elevation &&
        (key(652) || key(657)) &&
        is(x, z - 1, key(652) ? 644 : 649) &&
        at(x, z - 1).behavior === 192 &&
        at(x, z - 1).elevation === 3
      ) {
        // Keep the walkable part of the quilt flush with the floor.
        const tint = key(652) ? sea : rose;
        surface(tint, x, z - 0.95, 0.94, 1.91, 0.017);
        surface(linen, x, z - 1.64, 0.91, 0.23, 0.024);
        if (!solid(x, z)) continue;
        block(tint, x, 0.19, z, 0.94, 0.38, 0.92, 0.12);
        block(linen, x, 0.4, z + 0.17, 0.78, 0.19, 0.43, 0.09);
      }
      if (!solid(x, z)) continue;
      if ((key(655) && is(x, z - 1, 647)) || (key(559) && is(x, z - 1, 551))) {
        cabinet(x, z, 1);
        for (const [i, color] of [sea, linen, rose, brass, ink].entries()) {
          const h = 0.31 + 0.06 * ((i * 3) % 4);
          block(color, x - 0.29 + i * 0.14, 1.165 + h / 2, z - 0.21, 0.13, h, 0.37);
        }
      }
      if (key(597) && c.layer === 1 && c.behavior === 133 && is(x, z - 1, 592)) {
        const side = is(x + 1, z, 613) ? 1 : is(x - 1, z, 599) ? -1 : 0;
        if (side && solid(x + side, z)) {
          desk(x, z, side);
          block(honey, x + side, 0.73, z - 0.1, 0.99, 0.12, 0.79, 0.03);
          block(oak, x + side, 0.35, z - 0.15, 0.8, 0.7, 0.59);
          for (let i = 0; i < 3; i++)
            block([sea, linen, rose][i], x + side, 0.83 + i * 0.08, z - 0.12, 0.49, 0.08, 0.36).rotation.y =
              side * i * 0.09;
        }
      }
      if (c.key === "Building/2" && c.behavior === 134 && c.layer === 0) {
        if (is(x + 1, z, 576) && is(x + 2, z, 577) && solid(x + 1, z) && solid(x + 2, z)) {
          cabinet(x + 1, z, 3);
          block(ink, x + 1, 1.69, z - 0.22, 1.57, 1.06, 0.46, 0.09);
          block(0x547784, x + 1, 1.72, z + 0.018, 1.36, 0.79, 0.04);
          block(brass, x + 1.57, 1.24, z + 0.02, 0.09, 0.045, 0.04);
        } else if (is(x, z - 1, 598)) cabinet(x, z, 1);
      }
      if (
        key(697) &&
        is(x + 1, z, 698) &&
        is(x, z + 1, 705) &&
        is(x + 1, z + 1, 706) &&
        solid(x + 1, z) &&
        solid(x, z + 1) &&
        solid(x + 1, z + 1)
      )
        table(x + 0.5, z + 0.5, 2, 2);
      const storage = (u) =>
        solid(u, z) && [560, 561, 562, 579, 580].some((n) => is(u, z - 1, n) && is(u, z, n + 8));
      if (storage(x) && !storage(x - 1)) {
        let end = x + 1;
        while (storage(end)) end++;
        cabinet((x + end - 1) / 2, z, end - x);
      }
    }
}
