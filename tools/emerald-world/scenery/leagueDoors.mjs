// The closed north doors of the four trainers' rooms (16.0 to 16.3). The rooms
// are modelled with the way open. The app hangs one of these in the arch while
// the cartridge keeps tile (6, 2) solid. Model space is centred on that tile.
import * as T from "three";
import { leagueKit, gilt, gold, umber, sides, tint, mix } from "./regions/leagueKit.mjs";

// Arch sizes and palettes repeat each room's own k.portal call.
const rooms = [
  { spring: 1.72, point: 0, leaf: 0x4c1029, light: 0x85152f, dark: 0x15111d, mark: 0xfff0cf },
  { spring: 1.55, point: 0.32, leaf: 0x2c2f86, light: 0x4a4fb0, dark: 0x171334, mark: 0xfff0cf },
  { spring: 1.6, point: 0.42, leaf: 0x2a68b8, light: 0x5c9bd6, dark: 0x1d3354, mark: 0xf4fbff },
  { spring: 1.72, point: 0, leaf: 0x14614f, light: 0x2a8a6c, dark: 0x1a1a22, mark: 0xfff0cf },
];
const w = 0.74;

function door(id) {
  const { spring, point, leaf, light, dark, mark } = rooms[id];
  const root = new T.Group();
  const k = leagueKit({ root, random: () => 0.5 });
  const arch = k.archPath(w + 0.015, spring, { point });
  // The arch front stands at z = 2.42. The first riser starts at z = 1.51.
  k.local(0, 0, 0.2, () => {
    k.cut(leaf, arch, 0, 0.14, 0, { side: dark, front: (x, y) => mix(leaf, light, y / 2.6) });
    k.ribbon(gilt, k.inset(arch, 0.1), 0.05, 0.006, true);
    k.ribbon(umber, k.inset(arch, 0.15), 0.025, 0.006, true);
    k.shape(dark, k.rect(0, (spring + w) / 2, 0.03, spring + w - 0.1), 0.009);
    for (const s of sides) {
      k.cut(tint(light, 0.9), k.rect(s * 0.31, 0.46, 0.36, 0.5, 0.05), 0.03, 0.03, 0.02);
      k.kite(gold, s * 0.31, 0.46, 0.031, 0.08, 0.15, 0.03);
      k.block(gold, s * 0.09, 0.92, 0.03, 0.05, 0.26, 0.06);
    }
    k.disc(umber, 0.43, 0.02, 0, 1.52, 40);
    k.disc(gilt, 0.4, 0.03, 0, 1.52, 40);
    k.disc(dark, 0.355, 0.036, 0, 1.52, 40);
    k.local(0, 1.52, 0, () => k.insignia(id, 0.3, 0.046, dark, mark));
  });
  k.finish("League door " + id);
  return root;
}

export function* leagueDoors() {
  for (const id of rooms.keys()) yield ["league-door-" + id, door(id)];
}
