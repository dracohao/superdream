import { strict as assert } from "node:assert";
import { latestIPA } from "./public/latest.mjs";
const release = (v) => ({
  tag_name: "app-v" + v,
  draft: false,
  published_at: "2027-01-01T12:00:00Z",
  assets: [
    { name: "superdream-" + v + ".ipa", state: "uploaded", size: 41492317 },
  ],
});
const beta = release("0.1.0-beta.1");
const invalid = [
  { ...beta, tag_name: "graphics-2" },
  { ...beta, draft: true },
  { ...beta, published_at: null },
  { ...beta, assets: [] },
  { ...beta, assets: [{ ...beta.assets[0], state: "starter" }] },
  { ...beta, assets: [{ ...beta.assets[0], size: 0 }] },
  { ...beta, tag_name: "app-v9.9.9" },
];
assert.equal(latestIPA(invalid), undefined);
assert.equal(
  latestIPA([...invalid, beta]).url,
  "https://github.com/achimala/superdream/releases/download/app-v0.1.0-beta.1/superdream-0.1.0-beta.1.ipa",
);
assert.equal(latestIPA([beta, release("0.1.0")]).version, "0.1.0");
assert.equal(
  latestIPA([
    release("0.9.0"),
    release("0.10.0-beta.2"),
    release("0.10.0-beta.10"),
  ]).version,
  "0.10.0-beta.10",
);
