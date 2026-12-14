// NPC-only rows (npc: true; 開荒 garrison heroes and their skills) stay in .build/*.json for the engine, but players
// cannot field them, so the site never lists them.
export function playable<T extends { npc?: boolean }>(rows: T[]): T[] {
  return rows.filter((r) => !r.npc)
}
