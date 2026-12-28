// A saved team's free points (配點). A save carries them as `<p>_pt` ({ val: 50 }, only what was given), so a hero whose base the
// game or the data changes keeps the points and takes the new base. `<p>_st`, the stats themselves, is still written: pages
// from before `_pt` read it, and a simulation's side has nothing else.
import { STAT_KEYS, type StatMap } from './freePoints'
import legacyBases from './legacyBases.json'

/** The hero row as far as points need it. */
interface PointsRow { name: string; name_jp?: string | null; stats?: Partial<StatMap> }
type Points = Partial<StatMap>

/**
 * Lv50 bases heroes have had, in STAT_KEYS order: first the ones up to 2026-12-28, when saves got `_pt`, then older ones (100 each:
 * the catalog had no stats for the hero yet). What carries stats alone (a save from before, a simulation's side) was made on one of
 * these or on today's. When a base changes again, add the outgoing one: simulated sides still carry stats alone.
 */
const LEGACY: Readonly<Record<string, readonly (readonly number[])[]>> = legacyBases

/** A stored stat may be a fraction off its base (柳生宗嚴 133.89, now 134); half a point is another base (伊達政宗 186.5, now 185). */
const FRACTION = 0.25

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v)
const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const spent = (points: Points): number => STAT_KEYS.reduce((sum, k) => sum + (points[k] ?? 0), 0)

const baseOf = (hero: PointsRow): number[] | null =>
  STAT_KEYS.every((k) => finite(hero.stats?.[k])) ? STAT_KEYS.map((k) => hero.stats![k]!) : null

/** The points on a hero's stats, as saved; null for a hero without stats of its own (nothing to measure from). */
export function savedPoints(hero: PointsRow, stats: Partial<StatMap>): Points | null {
  const base = baseOf(hero)
  if (!base) return null
  const points: Points = {}
  STAT_KEYS.forEach((k, i) => {
    const n = Math.round((stats[k] ?? base[i]!) - base[i]!)
    if (n > 0) points[k] = n
  })
  return points
}

/** The points `stats` hold over `base`, and whether a player can have given them: whole, none negative, within `total`. */
function measure(stats: Record<string, unknown>, base: readonly number[], total: number): { points: Points; fits: boolean } {
  const points: Points = {}
  let fits = true
  STAT_KEYS.forEach((k, i) => {
    const v = stats[k]
    if (!finite(v)) return
    const n = Math.round(v - base[i]!)
    if (n < 0 || Math.abs(v - base[i]! - n) > FRACTION) fits = false
    if (n > 0) points[k] = n
  })
  return { points, fits: fits && spent(points) <= total }
}

/**
 * The points of stats saved without `_pt`: over the base they were made on. A base they match with no point spent settles it;
 * then the first they fit, the older bases first for a save and today's first for a simulation's side (`ran`), which still
 * carries stats alone. When they fit none (a team saved over its points), the first is taken as it is.
 */
function measuredPoints(hero: PointsRow, today: readonly number[], stats: Record<string, unknown>, total: number, ran: boolean): Points {
  const older = LEGACY[hero.name_jp || hero.name] ?? []
  const found = (ran ? [today, ...older] : [...older, today]).map((base) => measure(stats, base, total))
  return (found.find((m) => m.fits && spent(m.points) === 0) ?? found.find((m) => m.fits) ?? found[0]!).points
}

/** A role's stats as a save gives them, on the hero's base of today; as saved for a hero without stats here. Null when it gives none. */
export function restoredStats(hero: PointsRow, saved: { pt: unknown; st: unknown }, total: number, ran: boolean): StatMap | null {
  const base = baseOf(hero)
  if (!base) return isRecord(saved.st) ? (saved.st as unknown as StatMap) : null
  if (!isRecord(saved.pt) && !isRecord(saved.st)) return null
  const points = isRecord(saved.pt) ? saved.pt : measuredPoints(hero, base, saved.st as Record<string, unknown>, total, ran)
  const out = {} as StatMap
  STAT_KEYS.forEach((k, i) => {
    const n = points[k]
    out[k] = base[i]! + (finite(n) && n > 0 ? Math.round(n) : 0)
  })
  return out
}
