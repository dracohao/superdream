import { upstairs, bedroomActor } from "./home.mjs";

export const indoor = true;
export const name = "May’s House · 2F";
// The doll, item ball and player decoration slots have no town character rig.
export const liveActor = (event) => bedroomActor(event, 15, 142);
export const actors = { 1: 7, 14: 4 };

export default function maysRoom(brush) {
  upstairs(brush, {
    pc: 8,
    notebook: 7,
    picture: 6,
    console: 5,
    tv: 4,
    clock: 3,
    bed: 7,
    mat: 2.5,
    window: 7.35,
    motif: "blossom",
    consoleShell: 0xff8234,
    paint: 0x598e86,
    curtain: 0xe95c77,
    cloth: 0xa279ce,
    rug: 0xd96591,
    piping: 0xffbda9,
  });
}
