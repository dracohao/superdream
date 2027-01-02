import { upstairs, bedroomActor } from "./home.mjs";

export const indoor = true;
export const name = "Brendan’s House · 2F";
// 2–13 are decoration slots. 15 and 16 are conditional props, not NPCs.
export const liveActor = (event) => bedroomActor(event, 16, 163);
export const actors = { 1: 3, 14: 4 };

export default function brendansRoom(brush) {
  upstairs(brush, {
    pc: 0,
    notebook: 1,
    picture: 2,
    console: 3,
    tv: 4,
    clock: 5,
    bed: 1,
    mat: 5.5,
    window: 0.65,
    motif: "compass",
    consoleShell: 0x6253ca,
    paint: 0x347190,
    curtain: 0x41b2aa,
    cloth: 0x479ed1,
    rug: 0x3e79bb,
    piping: 0x97e2e3,
  });
}
