import { downstairs } from "./home.mjs";

export const indoor = true;
export const name = "May’s House · 1F";
export const actors = { 1: 4, 2: 2, 3: 2, 4: 4, 5: 8, 6: 3, 7: 7 };

export default function maysKitchen(brush) {
  downstairs(brush, {
    fridge: 10,
    sink: 8.5,
    hutch: 6.5,
    counter: 7.5,
    tv: 6,
    table: 6.5,
    windows: [8.65, 4.45],
    boxes: 0,
    enamel: 0xffd89a,
    paint: 0x609e70,
    curtain: 0xe96478,
    cloth: 0xffd255,
    rug: 0xd66e95,
    piping: 0xffc3b8,
  });
}
