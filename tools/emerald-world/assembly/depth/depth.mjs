const cardinal = new Set(["north", "south", "west", "east"]);
const vertical = (link) => link.direction === "dive" || link.direction === "emerge";

function verify(source, link, lookup) {
  const { direction, target, offset } = link;
  const fail = (reason) => {
    throw Error(`${source.id} ${direction} to ${target}: ${reason}`);
  };
  if (target === source.id || source.connections.some((c) => !vertical(c) && c.target === target))
    fail("conflicting destination");
  const other = lookup(target);
  if (!other || other.id !== target || other.presentation !== target || source.presentation !== source.id)
    fail("wrong map or presentation");

  const reverse = other.connections.filter(vertical);
  const opposite = direction === "dive" ? "emerge" : "dive";
  if (
    reverse.length !== 1 ||
    reverse[0].direction !== opposite ||
    reverse[0].target !== source.id ||
    other.connections.some((c) => !vertical(c) && c.target === source.id)
  )
    fail("expected one reciprocal " + opposite);

  // BPEE's direct warp passes local coordinates as signed bytes. It never
  // applies the seam offset. Accept only the observed zero-offset pairs.
  const { width, height } = source;
  if (
    offset !== 0 ||
    reverse[0].offset !== 0 ||
    ![width, height].every((n) => Number.isInteger(n) && n > 0 && n <= 128) ||
    width !== other.width ||
    height !== other.height
  )
    fail("unsupported transform");
  return { source: source.id, direction, target, transform: "identity", width, height };
}

// lookup must read the original header from the same verified cartridge.
// Only connected() and the region writer should see the walk projection.
export function prepare(reading, lookup, paint) {
  const walk = [],
    transitions = [];
  for (const link of reading.connections) {
    if (cardinal.has(link.direction)) walk.push(link);
    else if (!vertical(link)) throw Error("Unsupported connection " + link.direction);
    else if (transitions.length) throw Error("Multiple depth links on " + reading.id);
    else transitions.push(verify(reading, link, lookup));
  }
  if (!transitions.length) return { walk: reading, paint, transitions };
  return {
    walk: { ...reading, connections: walk },
    paint: (_, scene) => paint(reading, scene),
    transitions,
  };
}
