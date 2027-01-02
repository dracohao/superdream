import { downstairs } from "./home.mjs";

export const indoor = true;
export const name = "Brendan’s House · 1F";
// The porters follow the cartridge's two mover events, including their flags.
export const actors = { 1: 4, 2: 2, 3: 2, 4: 4, 5: 8, 6: 3, 7: 3 };

export default function brendansKitchen(brush) {
  downstairs(brush, {
    fridge: 0,
    sink: 1.5,
    hutch: 3.5,
    counter: 2.5,
    tv: 4,
    table: 3.5,
    windows: [1.6, 5.55],
    boxes: 10,
    enamel: 0x85d6c0,
    paint: 0x397f80,
    curtain: 0xf57448,
    cloth: 0xfba696,
    rug: 0x467ebe,
    piping: 0x8bdde1,
  });
}
