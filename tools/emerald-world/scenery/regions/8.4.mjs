import center from "./center.mjs";

export const indoor = true;
export const name = "Petalburg City Pokémon Center 1F";
export const actors = { 1: 4, 2: 8, 3: 2, 4: 3, 5: 7 };

export default function petalburg(brush) {
  center(brush, {
    view: "pond",
    enamel: 0x117d90,
    lining: 0x6be1cc,
    bloom: 0xff8291,
    sky: 0x80d9d2,
    hills: 0x258176,
    roof: 0xc83c45,
  });
}
