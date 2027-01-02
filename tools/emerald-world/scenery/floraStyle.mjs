// The surface half of the outdoor style: what things are painted with, not
// where they stand. Change this file, floraPaint.mjs and Flora.metal, then
// recompile, and every converted map follows without touching a layout.
import * as T from "three";
const color = (c) => new T.Color(c);

// Numbers of the four surfaces in Flora.metal.
export const material = { ground: 51, leaf: 52, wood: 53, blade: 54 };

// Shade to light. Littleroot's five greens and their relatives.
export const palettes = {
  oak: [0x17434c, 0x1f6250, 0x36864a, 0x74b03f, 0xb9d257].map(color),
  zelkova: [0x1f524a, 0x2f7843, 0x58a03f, 0x8cc24a, 0xc3dd62].map(color),
  camphor: [0x173c48, 0x1c5650, 0x2a7450, 0x529a48, 0x93bd52].map(color),
  cedar: [0x15363f, 0x1a4c4b, 0x27684f, 0x458750, 0x86ad5b].map(color),
  laurel: [0x163f43, 0x216048, 0x3a8443, 0x7bb046, 0xc4d868].map(color),
  fern: [0x1c4d3c, 0x357a3a, 0x6aa63c, 0xa7cb4a, 0xd9e274].map(color),
};
export const barks = { oak: 0x7d5a47, zelkova: 0x8c6f5c, camphor: 0x6d4d42, cedar: 0x7a4a36 };
export const blooms = {
  rose: [0xe8809b, 0xf3a5b4, 0xd9668a].map(color),
  white: [0xf6efdc, 0xfff8ea, 0xf1dfc4].map(color),
  violet: [0x9d8fd8, 0xb7a6ea, 0x7f7bcb].map(color),
};
export const crowns = {
  // clear trunk, canopy height, spread, boughs, squash
  oak: {
    fork: 0.92,
    crown: 1.72,
    reach: 0.86,
    boughs: 8,
    r: [0.52, 0.68],
    h: 0.74,
    girth: 0.17,
    tiles: [0, 1, 2, 3],
    size: 0.74,
    cover: 0.74,
  },
  camphor: {
    fork: 0.8,
    crown: 1.62,
    reach: 1.02,
    boughs: 10,
    r: [0.44, 0.62],
    h: 0.68,
    girth: 0.2,
    tiles: [4, 5, 0],
    size: 0.68,
    cover: 0.78,
  },
  zelkova: {
    fork: 1.02,
    crown: 2.02,
    reach: 0.62,
    boughs: 8,
    r: [0.4, 0.55],
    h: 0.92,
    girth: 0.125,
    tiles: [4, 5],
    size: 0.6,
    cover: 0.86,
  },
};
// Linear pigments, cool to warm.
export const turf = {
  root: [
    [0.043, 0.165, 0.045],
    [0.06, 0.2, 0.045],
  ],
  stem: [
    [0.09, 0.33, 0.055],
    [0.33, 0.56, 0.07],
  ],
  tip: [
    [0.25, 0.6, 0.1],
    [0.77, 0.84, 0.19],
  ],
  stalk: [0x1f5a2c, 0x3c7c2c].map(color),
};
export const tallGrass = {
  root: [
    [0.022, 0.13, 0.055],
    [0.035, 0.16, 0.05],
  ],
  stem: [
    [0.03, 0.24, 0.1],
    [0.07, 0.36, 0.1],
  ],
  tip: [
    [0.1, 0.48, 0.17],
    [0.42, 0.72, 0.2],
  ],
};
export const soil = [0x6a4429, 0x9a6438, 0xb98048, 0x7e5032].map(color);
export const rootling = color(0x6b4a34);
export const chips = [0xbe8b62, 0xf4d09a, 0xe5b17c, 0xd8a978, 0xeed3a4, 0xbd926e].map(color);
export const rocks = [0x8f9488, 0x9c9484, 0x7d8a84].map(color);
export const drifts = [0xfff6de, 0xffb536, 0xff9d8a, 0xfffdf4, 0xb9a5ee, 0xffd768];
