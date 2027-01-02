// Alias zero reserves an event for live presentation and suppresses the
// town fallback. Save-template visibility is authoritative in both encodings.
export function caveObjects(events, aliases) {
  const actors = { ...events.actors };
  const propIDs = events.propIDs.filter((id) => {
    if (events.graphics[id] !== 86 || aliases?.[id] !== 0) return true;
    actors[id] = 0;
    return false;
  });
  return { ...events, actors, propIDs };
}

// The cartridge stores object templates, not a renderer alias table.
// A cave room containing only pickups and breakable rocks uses the live
// aliases for its breakable objects. Mixed rooms keep the normal prop list
// and their existing actors, including pushable Strength boulders (87).
export function regionObjects(reading, events) {
  if (!reading?.actors?.length || !events.propIDs.some((id) => events.graphics[id] === 86)) return events;
  const aliases = {};
  for (const { localID, graphics } of reading.actors) {
    if (graphics === 59) continue;
    if (graphics !== 86) return events;
    aliases[localID] = 0;
  }
  if (!reading.cells.some((cell) => cell.key.startsWith("Cave/"))) return events;
  return caveObjects(events, aliases);
}
