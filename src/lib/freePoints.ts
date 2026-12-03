// A hero's free stat points, for every surface that shows or spends them.

/** Heroes with free points beyond the rule, by cfg_id, from one breakthrough star up. 豐臣秀吉's 立身出世: 每升級10次，獲得3點可分配屬性點數. */
const EXTRA_FREE_POINTS: Readonly<Record<number, number>> = { 10006: 15 }

/** Base 50 free points, +10 per breakthrough star, plus the hero's own extra from one star up. */
export function freePointsTotal(hero: { cfg_id?: number } | null | undefined, breakthrough: number | undefined): number {
  const stars = breakthrough ?? 0
  const extra = stars >= 1 ? (EXTRA_FREE_POINTS[hero?.cfg_id ?? -1] ?? 0) : 0
  return 50 + stars * 10 + extra
}

export const STAT_KEYS = ['lea', 'val', 'int', 'pol', 'cha', 'spd'] as const
export type StatKey = typeof STAT_KEYS[number]
export type StatMap = Record<StatKey, number>

/** The free points not spent yet: negative for a spread saved over budget. A negative bonus spends nothing. */
export function pointsLeft(bonus: StatMap, total: number): number {
  return total - STAT_KEYS.reduce((sum, k) => sum + Math.max(0, bonus[k]), 0)
}

/** The most one stat can hold now: its own points and what is left. Over budget (`left` < 0) it can only go down. */
export function bonusCap(bonus: number, left: number): number {
  return Math.max(0, bonus) + Math.max(0, left)
}

/**
 * The spread with one stat set as near to `wanted` as the budget allows: whole points, 0 .. bonusCap. The same
 * object comes back when that changes nothing.
 */
export function withBonus(bonus: StatMap, key: StatKey, wanted: number, total: number): StatMap {
  const cap = bonusCap(bonus[key], pointsLeft(bonus, total))
  const next = Math.max(0, Math.min(Math.round(wanted), cap))
  return next === bonus[key] ? bonus : { ...bonus, [key]: next }
}

/**
 * Fits a spread of free points into `total`: what the positive bonuses spend beyond it comes off the stat with the
 * largest bonus, and off the next largest once that one is at 0 (ties in STAT_KEYS order). Negative bonuses stay.
 * With nothing beyond `total` the same object comes back.
 */
export function trimBonus(bonus: StatMap, total: number): StatMap {
  let overflow = -pointsLeft(bonus, total)
  if (overflow <= 0) return bonus
  const out = { ...bonus }
  const largestFirst = STAT_KEYS.filter((k) => bonus[k] > 0).sort((a, b) => bonus[b] - bonus[a])
  for (const k of largestFirst) {
    const cut = Math.min(out[k], overflow)
    out[k] -= cut
    overflow -= cut
    if (overflow <= 0) break
  }
  return out
}

/**
 * A hero's stats (absolute: base + bonus) once the user drops the breakthrough stars to `stars`: the free points
 * that no longer fit come off (trimBonus), every other stat stays as stored. The same object comes back when all
 * fits; a stat the stored set lacks stays out. For the user's own star change only: a saved lineup that is over
 * budget loads as it is.
 */
export function trimStatsToStars(
  hero: { cfg_id?: number; stats?: StatMap } | null | undefined,
  stats: StatMap,
  stars: number,
): StatMap {
  const base = hero?.stats
  if (!base) return stats
  const bonus = { ...stats }
  for (const k of STAT_KEYS) bonus[k] = (stats[k] ?? 0) - (base[k] ?? 0)
  const kept = trimBonus(bonus, freePointsTotal(hero, stars))
  if (kept === bonus) return stats
  const out = { ...stats }
  for (const k of STAT_KEYS) if (kept[k] !== bonus[k]) out[k] = stats[k] - (bonus[k] - kept[k])
  return out
}
