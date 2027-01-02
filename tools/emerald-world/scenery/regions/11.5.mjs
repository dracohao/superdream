import center from "./center.mjs";

export const indoor = true;
export const name = "Rustboro City Pokémon Center 1F";
export const actors = { 1: 4, 2: 8, 3: 3, 4: 1 };

export default function rustboro(brush) {
  center(brush, {
    view: "skyline",
    enamel: 0x405e91,
    lining: 0x8ccdec,
    bloom: 0xffad38,
    sky: 0xffae79,
    hills: 0x886184,
    roof: 0xb43b32,
  });
}
