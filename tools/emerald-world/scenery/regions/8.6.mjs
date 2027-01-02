import mart from "./mart.mjs";

export const name = "Petalburg City Mart";
export const indoor = true;
export const actors = { 1: 8, 2: 2, 3: 3, 4: 7 };

export default function petalburg(brush) {
  mart(brush, {
    feature: "woodland",
    enamel: 0x168f92,
    lining: 0x155567,
    accent: 0xf59a42,
    blossom: 0xff8594,
    tile: 0xa7d9bb,
  });
}
