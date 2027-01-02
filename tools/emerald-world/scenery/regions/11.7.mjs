import mart from "./mart.mjs";

export const name = "Rustboro City Mart";
export const indoor = true;
// Both the youngster and the Bug Catcher use the small cap-and-pack rig.
export const actors = { 1: 8, 2: 3, 3: 7, 4: 3 };

export default function rustboro(brush) {
  mart(brush, {
    feature: "quarry",
    enamel: 0x437cc1,
    lining: 0x293f74,
    accent: 0xe5764b,
    blossom: 0xffbc42,
    tile: 0xb6d9cc,
  });
}
