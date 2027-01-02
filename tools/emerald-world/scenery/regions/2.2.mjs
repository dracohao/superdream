import center from "./center.mjs";

export const indoor = true;
export const name = "Oldale Town Pokémon Center 1F";
export const actors = { 1: 4, 2: 8, 3: 3, 4: 1 };

export default function oldale(brush) {
  center(brush, {
    view: "orchard",
    enamel: 0x298774,
    lining: 0x99d570,
    bloom: 0xffedab,
    sky: 0x62cde7,
    hills: 0x619e52,
    roof: 0xda4730,
  });
}
