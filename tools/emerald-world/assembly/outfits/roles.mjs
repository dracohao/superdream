// Select only a backup mesh from the small town cast. PropCatalog and
// HumanCatalog still choose the actual mounted model first. In particular
// never remap live-only (0), absent, vehicle, rescue, or variable entries.
const people = new Set([1, 2, 3, 4, 7, 8]);

export function fallbackRoles(actors, records) {
  const challengers = records.filter((a) => a.trainer && !a.invisible);
  // Use the native field's outer range (townActors) symmetrically so
  // a distant bystander cannot turn an unrelated crowd into a class.
  const nearby = (a, b) => Math.abs(a.x - b.x) <= 10 && Math.abs(a.z - b.z) <= 9;
  const guides = records.filter(
    (a) => a.graphics === 23 && !a.trainer && !a.invisible && challengers.some((b) => nearby(a, b)),
  );
  const clinic = records.some((a) => a.graphics === 58 && !a.invisible);
  const ordinal = new Map();
  for (const actor of [...records].sort((a, b) => a.localID - b.localID)) {
    const { localID: id, graphics, trainer, invisible } = actor;
    if (!people.has(actors[id]) || graphics >= 240) continue;
    if (invisible) {
      // Talk targets do not get a fallback body. A live sprite that becomes
      // visible still has its original graphic and private outfit lookup.
      actors[id] = 0;
      continue;
    }
    if (!trainer) {
      if (guides.includes(actor)) actors[id] = 8;
      if (graphics === 34 && clinic) actors[id] = 7;
      continue;
    }
    // Distinguish athletes from the room's guide when they would share
    // the same backup coat. Fashion trainers have a separate athletic cut.
    if (guides.length && (graphics === 66 || graphics === 48)) actors[id] = 2;
    if (graphics === 45) actors[id] = 7;
    // Two stationary trainers can share a sprite. Alternate compatible
    // silhouettes by local order, independent of serialization order.
    if (actor.fixedFacing && (graphics === 14 || graphics === 34)) {
      const count = ordinal.get(graphics) ?? 0;
      if (count % 2) actors[id] = 7;
      ordinal.set(graphics, count + 1);
    }
  }
}
