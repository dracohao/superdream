import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { checkScene, packedSheets } from "./validate.mjs";
import { readCartridge } from "./scenery/region.mjs";
import { plan, staticMaps } from "./assembly/compose/compose.mjs";
import { authored } from "./scenery/region.mjs";

function cli(...args) {
  return spawnSync(process.execPath, [join(import.meta.dirname, "build.mjs"), ...args], {
    encoding: "utf8",
    cwd: tmpdir(),
  });
}

function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(), "world-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("catalog resolves every map and imports each selected generator", async () => {
  const result = cli("--list");
  assert.equal(result.status, 0, result.stderr);
  const routes = JSON.parse(result.stdout);
  assert.equal(Object.keys(routes).length, 518);
  assert.equal(staticMaps.length, 509);
  assert.equal(staticMaps.filter(authored).length, 212);
  assert.equal(routes["0.9"], "scenery/town/littleroot.js");
  assert.equal(routes["26.3"], "runtime");
  for (const name of new Set(staticMaps.map((id) => routes[id]))) {
    const mod = await import(pathToFileURL(join(import.meta.dirname, name)));
    assert.equal(typeof (name.startsWith("scenery/") ? mod.default : mod.paint), "function", name);
  }
  assert.throws(() => plan(["99.99"]), /Uncovered/);
});

test("ROM-free mesh has exact vertex, color, UV and index bytes", (t) => {
  const out = join(scratch(t), "two draws");
  const result = cli("--sample", "--out", out);
  assert.equal(result.status, 0, result.stderr);
  const stem = join(out, "scene");
  const { chunks, bytes } = JSON.parse(readFileSync(stem + ".json"));
  assert.equal(bytes, 208);
  assert.deepEqual(
    chunks.map((c) => [c.material, c.tex, c.vertex, c.start, c.count]),
    [
      [0, 0, 0, 80, 6],
      [2, 1, 104, 184, 6],
    ],
  );
  const data = readFileSync(stem + ".bin");
  assert.equal(data.readInt16LE(0), -768);
  assert.deepEqual([...data.subarray(10, 17)], [128, 255, 128, 0, 80, 160, 40]);
  assert.equal(data.readInt16LE(104 + 40 + 6), 1024);
  assert.equal(data.readInt16LE(104 + 40 + 8), 1024);
  assert.equal(data[104 + 40 + 13], 255);
  assert.notEqual(cli("--sample", "--out", out).status, 0);
  assert.deepEqual(readFileSync(stem + ".bin"), data);
  data.writeUInt32LE(4, 80);
  writeFileSync(stem + ".bin", data);
  assert.throws(() => checkScene(stem), /index/);
});

test("reject stale inputs, duplicate requests and existing output", (t) => {
  const dir = scratch(t),
    rom = join(dir, "test.gba");
  writeFileSync(rom, Buffer.alloc(1 << 24));
  assert.throws(() => readCartridge(rom), /revision/);
  const args = ["--rom", rom, "--out", join(dir, "result")];
  assert.match(cli(...args, "--map", "0.9").stderr, /--town/);
  assert.match(cli(...args, "--map", "26.3").stderr, /runtime/);
  assert.match(cli(...args, "--map", "0.12", "--map", "0.12").stderr, /Duplicate/);
  assert.match(cli("--rom", rom, "--out", dir, "--town").stderr, /already exists/);
  assert.match(cli(...args, "--all").stderr, /revision/);
  assert.throws(() => readFileSync(join(dir, "result")), { code: "ENOENT" });
});

test("packed artwork follows material IDs and rejects ambiguous or unsafe slots", (t) => {
  const dir = scratch(t);
  const chunks = [
    { material: 3, tex: 4, actor: 0 },
    { material: 4, tex: 1, actor: 0 },
    { material: 5, tex: 3, actor: 0 },
  ];
  function read() {
    writeFileSync(join(dir, "scene.json"), JSON.stringify({ textures: 5, chunks }));
    return packedSheets(dir);
  }
  assert.deepEqual(
    read(),
    [4, 1, 3].map((n) => join(dir, "t" + n + ".png")),
  );
  chunks.push({ material: 3, tex: 2, actor: 0 });
  assert.throws(read, /material 3/);
  chunks.pop();
  chunks[0].tex = "../bad";
  assert.throws(read, /material 3/);
});
