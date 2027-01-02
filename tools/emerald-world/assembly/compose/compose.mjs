import { execFileSync } from "node:child_process";
import { lstatSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { checkScene } from "../../validate.mjs";
import { authored, compileAuthored } from "../../scenery/region.mjs";
import { prepare } from "../depth/depth.mjs";
import { build } from "../brush/brush.mjs";

const here = import.meta.dirname;
const root = resolve(here, "../../../..");
const { maps, layoutSets, live } = JSON.parse(readFileSync(join(here, "../../catalog.json")));
const alternates = JSON.parse(readFileSync(join(here, "../../scenery/alternate-layouts.json")));
export const staticMaps = Object.keys(maps).filter((id) => id !== "0.9" && !live.includes(id));

function native(id) {
  const [group, number] = id.split(".").map(Number);
  return group + 256 * number;
}

function presentation(number) {
  return (number & 255) + "." + (number >> 8);
}

export function read(rom, id, layout) {
  const args = ["-B", join(here, "../reader/read.py"), "--rom", rom, "--map", id];
  if (layout !== undefined) args.push("--layout", String(layout));
  return JSON.parse(execFileSync("python3", args, { maxBuffer: 4 << 20 }));
}

// Shared painters still receive the original qualified bank on every cell.
// Never collapse unknown banks to a generic family.
const painterGroups = new Map([
  ...["RedCave", "BlueCave", "YellowCave", "BrownCave", "Shrub", "Tree"].map((kind) => [
    "SecretBase/SecretBase" + kind,
    "secretbase",
  ]),
  ["General/BattleFrontierOutsideEast", "frontierpark"],
  ["General/BattleFrontierOutsideWest", "frontierpark"],
]);

export function plan(ids, families = join(here, "../families")) {
  const jobs = [],
    missing = new Map();
  for (const id of ids) {
    if (!Object.hasOwn(maps, id)) throw Error("Uncovered map " + id);
    for (const layout of [maps[id][0], alternates[id]]) {
      if (layout === undefined) continue;
      const banks = layoutSets[layout - 1];
      const family = painterGroups.get(banks.join("/")) ?? banks[1].toLowerCase();
      const file = join(families, family, "paint.mjs");
      if (!lstatSync(file, { throwIfNoEntry: false })?.isFile()) {
        const pair = banks.join("/");
        if (!missing.has(pair)) missing.set(pair, []);
        missing.get(pair).push(id);
      }
      jobs.push({ id, layout, banks, file, number: native(id) + (layout === maps[id][0] ? 0 : 65536) });
    }
  }
  if (missing.size)
    throw Error(
      "Unsupported families\n" + [...missing].map(([pair, ids]) => pair + " " + ids.join(", ")).join("\n"),
    );
  return jobs.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.number - b.number));
}

const opposite = { north: "south", south: "north", west: "east", east: "west" };

export function connected(rom, paint) {
  return (reading, scene) => {
    const sizes = {};
    for (const { direction, target, offset } of reading.connections) {
      if (!Object.hasOwn(opposite, direction)) throw Error("Unsupported connection " + direction);
      const other = read(rom, target);
      const axis = direction === "north" || direction === "south" ? "width" : "height";
      // In local coordinates the target occupies [offset, offset + span).
      if (
        offset >= reading[axis] ||
        offset + other[axis] <= 0 ||
        !other.connections.some(
          (link) =>
            link.target === reading.id && link.direction === opposite[direction] && link.offset === -offset,
        )
      )
        throw Error("Inconsistent connection " + reading.id + " to " + target);
      sizes[target] = { width: other.width, height: other.height };
    }
    scene.userData.neighbors = sizes;
    return paint(reading, scene);
  };
}

// Dive and emerge are cartridge warps, never walkable seams. Keep the
// original connections for the painter and verify both ends before encoding.
export function buildRegion(rom, reading, paint, part, stage = () => {}) {
  stage("connected");
  const depth = prepare(reading, (id) => read(rom, id), paint);
  stage("brush");
  build(
    depth.walk,
    (r, scene) => {
      stage("connected");
      const result = connected(rom, (...args) => {
        stage("paint");
        return depth.paint(...args);
      })(r, scene);
      stage("brush");
      return result;
    },
    part,
  );
  return depth.transitions;
}

// Cross-check the old exporter against the independent cartridge reader.
// Drawn positions, garden beds and path curves are intentionally artistic.
export function verifyCartridge(rom, r, header, number) {
  if (
    header.id !== number ||
    r.presentation !== presentation(number) ||
    header.width !== r.width ||
    header.height !== r.height
  )
    throw Error("Map dimensions or ID differ from cartridge " + r.presentation);
  const events = Object.fromEntries(r.actors.map((a) => [a.localID, a.graphics]));
  if (JSON.stringify(header.graphics) !== JSON.stringify(events))
    throw Error("Event graphics differ from cartridge " + r.presentation);
  const { walk } = prepare(
    r,
    (id) => read(rom, id),
    () => {},
  );
  const links = walk.connections.map(({ target, direction, offset }) => {
    const other = read(rom, target);
    const axis = direction === "north" || direction === "south" ? "width" : "height";
    if (
      offset >= r[axis] ||
      offset + other[axis] <= 0 ||
      !other.connections.some(
        (c) => c.target === r.id && c.direction === opposite[direction] && c.offset === -offset,
      )
    )
      throw Error("Inconsistent connection " + r.id + " to " + target);
    const x = direction === "west" ? -other.width : direction === "east" ? r.width : offset;
    const z = direction === "north" ? -other.height : direction === "south" ? r.height : offset;
    return { id: native(target), x, z };
  });
  if (JSON.stringify(header.links) !== JSON.stringify(links))
    throw Error("Links differ from cartridge " + r.presentation);
}

export async function assemble({ rom, out, map, scene, models }) {
  if (!rom || !out || !map?.length)
    throw Error("Expected --rom FILE --out NEW_DIR (--map GROUP.NUMBER ... | --all)");
  const destination = resolve(out);
  if (lstatSync(destination, { throwIfNoEntry: false })) throw Error("Output already exists");
  const ids = map;
  for (const id of ids) if (!staticMaps.includes(id)) throw Error("Expected a static map ID, got " + id);
  if (new Set(ids).size !== ids.length) throw Error("Duplicate map");
  // A family is only the fallback for a map without an individual script.
  // Missing art must never silently replace a town with a tile approximation.
  const scripts = ids.filter(authored);
  const jobs = plan(ids.filter((id) => !authored(id)));
  if (scripts.length && (!scene || !models))
    throw Error("Authored maps require --scene PACK/scene.json and --models SOURCE_MODELS");
  const scratch = mkdtempSync(join(dirname(destination), ".compose-"));
  try {
    const stage = join(scratch, "set"),
      regions = join(stage, "regions");
    mkdirSync(stage, { mode: 0o700 });
    mkdirSync(regions);
    const emitted = new Set();
    let leaves = 0;
    if (scripts.length) {
      const result = await compileAuthored(scripts, { rom, scene, models, out: stage });
      leaves = result.leaves;
      for (const id of scripts) {
        for (const number of [native(id), ...(Object.hasOwn(alternates, id) ? [native(id) + 65536] : [])]) {
          const stem = presentation(number);
          const header = JSON.parse(readFileSync(join(regions, stem + ".json")));
          if (typeof header.name !== "string" || !header.name.trim() || /^\d+\.\d+$/.test(header.name))
            throw Error("Missing area name for " + stem);
          const r = read(rom, id, number >= 65536 ? alternates[id] : undefined);
          verifyCartridge(rom, r, header, number);
          emitted.add(number);
        }
      }
    }
    for (const { id, layout, banks, file, number } of jobs) {
      const r = read(rom, id, layout);
      const stem = presentation(number);
      if (r.id !== id || r.layout !== layout || r.presentation !== stem || emitted.has(number))
        throw Error("Stale or duplicate presentation " + stem);
      for (const cell of [...r.cells, ...r.border]) {
        const code = cell.word & 1023;
        if (cell.key !== banks[code >> 9] + "/" + code) throw Error("Uncovered key " + cell.key);
      }
      const { paint } = await import(pathToFileURL(file));
      const part = join(scratch, stem);
      try {
        buildRegion(rom, r, paint, part);
      } catch (error) {
        throw Error(stem + " " + banks.join("/") + " " + error.message);
      }
      for (const ext of [".json", ".bin"])
        renameSync(join(part, "regions", stem + ext), join(regions, stem + ext));
      emitted.add(number);
    }
    for (const id of ids) {
      if (!Object.hasOwn(alternates, id)) continue;
      const alt = presentation(native(id) + 65536);
      if (
        !emitted.has(native(alt)) ||
        readFileSync(join(regions, alt + ".bin")).equals(readFileSync(join(regions, id + ".bin")))
      )
        throw Error("Stale alternate geometry " + alt);
    }

    if (process.platform === "darwin") {
      decode(scratch, destination, stage, [...emitted], leaves);
    } else {
      console.log("Using portable mesh validation. The Swift runtime check requires macOS.");
      for (const number of emitted) checkScene(join(regions, presentation(number)), leaves);
      mkdirSync(destination);
      renameSync(regions, join(destination, "regions"));
    }
    console.log("Decoded", emitted.size, "regions in", destination);
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

export function decode(scratch, destination, stage, numbers, leaves = 0) {
  const exe = join(scratch, "decode"),
    cache = join(scratch, "modules");
  execFileSync(
    "swiftc",
    [
      "-O",
      "-swift-version",
      "5",
      "-module-cache-path",
      cache,
      join(root, "ios/Packages/Emerald/Sources/Region.swift"),
      join(root, "ios/Packages/Emerald/Sources/LedgeRelief.swift"),
      join(here, "Support.swift"),
      join(here, "Decode.swift"),
      "-o",
      exe,
    ],
    { env: { ...process.env, TMPDIR: scratch, CLANG_MODULE_CACHE_PATH: cache } },
  );
  execFileSync(exe, [destination, stage, String(leaves), ...numbers.map(String)]);
}
