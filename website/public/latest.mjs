// Only accept official, public app releases with a finished, matching IPA.
export function latestIPA(rows) {
  const candidates = [];
  for (const row of rows) {
    const tag = row.tag_name;
    const match = /^app-v(\d+)\.(\d+)\.(\d+)(?:-beta\.([1-9]\d*))?$/.exec(tag);
    if (!match || row.draft !== false || !Date.parse(row.published_at))
      continue;
    const version = tag.slice(5);
    const name = "superdream-" + version + ".ipa";
    const file = row.assets?.find(
      (a) => a.name === name && a.state === "uploaded" && a.size > 0,
    );
    if (!file) continue;
    const base = "https://github.com/achimala/superdream/releases/";
    candidates.push({
      version,
      name,
      beta: Boolean(match[4] || row.prerelease),
      url: base + "download/" + tag + "/" + name,
      notes: base + "tag/" + tag,
      size: Math.ceil(file.size / 1e6),
      order: [
        Number(match[1]),
        Number(match[2]),
        Number(match[3]),
        Number(match[4] || Infinity),
      ],
    });
  }
  return candidates.sort((a, b) => {
    for (let i = 0; i < a.order.length; i++) {
      if (a.order[i] !== b.order[i]) return b.order[i] - a.order[i];
    }
    return 0;
  })[0];
}
