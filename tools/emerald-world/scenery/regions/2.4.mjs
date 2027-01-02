import mart from "./mart.mjs";

export const name = "Oldale Town Mart";
export const indoor = true;
export const actors = { 1: 8, 2: 4, 3: 3 };

export default function oldale(brush) {
  mart(brush, {
    feature: "orchard",
    enamel: 0x238dc4,
    lining: 0x195581,
    accent: 0xff9946,
    blossom: 0xffeee0,
    tile: 0xb2dfba,
  });
}
