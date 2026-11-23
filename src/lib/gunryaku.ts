// PK3 時勢武英 (the engine's gunryaku): which options a boosted hero may pick, and the 拓印 skills that come with one.
// The table is .build/gunryaku.json (script/build_gunryaku.py, from the engine's catalog/gunryaku.yaml; the paid
// site carries a copy of this file); heroes and skills by JP key, options by cfg id. A role keeps its picks as a list of ids
// (specials and normals together, in pick order); saves carry it as <p>_gr. Pure: the table comes in.
import table from '../../.build/gunryaku.json'

export interface GunryakuOption {
  name: string
  name_jp: string
  text: string
  /** Team COST it adds (提格). */
  cost?: number
  /** How it changes a skill of its hero, for the skill's text (site-owned: data/gunryaku_skill.yaml). */
  skill?: GunryakuSkillMod
}

export interface GunryakuSkillMod {
  /** The hero's own skill, or the two taught ones. */
  of: 'own' | 'taught'
  /** Only a skill of this type; absent: any. */
  type?: string
  /** It changes the 大將 effect. */
  part?: 'commander'
  /** Activation rate, percentage points, added at max level. */
  rate?: number
}

export interface GunryakuSkill {
  name: string
  name_jp: string
  /** JP key of the skill it is the same as: the two count as one skill on a team. */
  base: string
  /** JP key of the one hero that may carry it. */
  learner: string
  /** Its catalog row: its base's, under its own name, cfg id and learner (it is not in skills.json). */
  row: Record<string, unknown>
  /** Its base's Japanese overlay entry under its own name, when the base has one. */
  ja?: Record<string, unknown>
}

export interface GunryakuTable {
  season: { id: string; starts: string; ends: string | null }
  /** Upper bounds per hero; fewer is fine. */
  pick: { special: number; normal: number }
  values_source: string
  heroes: Record<string, { special: number[]; normal: number[] }>
  options: Record<string, GunryakuOption>
  /** The 拓印 skills by cfg id; each is one hero's special option too. */
  skills: Record<string, GunryakuSkill>
}

// The build checks the shape (script/build_gunryaku.py); JSON types its string unions as string.
export const GUNRYAKU = table as GunryakuTable

export type GunryakuKind = 'special' | 'normal'

export interface GunryakuChoice {
  id: number
  kind: GunryakuKind
  name: string
  name_jp: string
  text: string
  cost: number
  /** Set when the choice is a 拓印 skill: its JP key. */
  skill?: string
}

/** The hero's options, specials first; empty for a hero with no 時勢武英. */
export function gunryakuChoices(heroKey: string | null | undefined, data: GunryakuTable = GUNRYAKU): GunryakuChoice[] {
  const hero = heroKey ? data.heroes[heroKey] : undefined
  if (!hero) return []
  const choice = (kind: GunryakuKind) => (id: number): GunryakuChoice => {
    const skill = data.skills[id]
    if (skill) return { id, kind, name: skill.name, name_jp: skill.name_jp, text: '', cost: 0, skill: skill.name_jp }
    const o = data.options[id]!
    return { id, kind, name: o.name, name_jp: o.name_jp, text: o.text, cost: o.cost ?? 0 }
  }
  return [...hero.special.map(choice('special')), ...hero.normal.map(choice('normal'))]
}

export const isGunryakuHero = (heroKey: string | null | undefined, data: GunryakuTable = GUNRYAKU): boolean => !!heroKey && heroKey in data.heroes

/**
 * `picks` as the table allows them for the hero: ids of its own lists only, no repeats, at most `pick.special`
 * specials (the last one picked wins) and `pick.normal` normals (the first ones kept), in the order given.
 */
export function normalizeGunryaku(heroKey: string | null | undefined, picks: readonly unknown[] | null | undefined, data: GunryakuTable = GUNRYAKU): number[] {
  const hero = heroKey ? data.heroes[heroKey] : undefined
  if (!hero || !Array.isArray(picks)) return []
  const ids = [...new Set(picks.filter((p): p is number => typeof p === 'number'))]
  const specials = ids.filter((id) => hero.special.includes(id)).slice(-data.pick.special)
  const normals = ids.filter((id) => hero.normal.includes(id)).slice(0, data.pick.normal)
  return ids.filter((id) => specials.includes(id) || normals.includes(id))
}

/** Toggles `id` in the hero's picks: a special replaces the other special; a normal past the bound is refused. */
export function toggleGunryaku(heroKey: string, picks: readonly number[], id: number, data: GunryakuTable = GUNRYAKU): number[] {
  if (picks.includes(id)) return picks.filter((p) => p !== id)
  const hero = data.heroes[heroKey]
  if (!hero) return [...picks]
  if (hero.special.includes(id)) return normalizeGunryaku(heroKey, [...picks.filter((p) => !hero.special.includes(p)), id], data)
  const normals = picks.filter((p) => hero.normal.includes(p)).length
  return normals >= data.pick.normal ? [...picks] : normalizeGunryaku(heroKey, [...picks, id], data)
}

/** The team COST the picks add. */
export const gunryakuCost = (picks: readonly number[], data: GunryakuTable = GUNRYAKU): number =>
  picks.reduce((sum, id) => sum + (data.options[id]?.cost ?? 0), 0)

/** The 拓印 skill a JP skill key names, or null. */
export function tuoSkill(skillKey: string | null | undefined, data: GunryakuTable = GUNRYAKU): (GunryakuSkill & { id: number }) | null {
  if (!skillKey) return null
  for (const [id, s] of Object.entries(data.skills)) if (s.name_jp === skillKey || s.name === skillKey) return { ...s, id: Number(id) }
  return null
}

/** The skill key a team counts it as: a 拓印 skill is its base. */
export const skillIdentity = (skillKey: string, data: GunryakuTable = GUNRYAKU): string => tuoSkill(skillKey, data)?.base ?? skillKey

/**
 * The picks with the 拓印 ones following the slots: a 拓印 skill of the hero's in `slotSkills` (JP keys) is its special
 * pick, replacing the other special; a 拓印 pick whose skill is in no slot goes.
 */
export function syncTuoPicks(heroKey: string | null | undefined, picks: readonly number[], slotSkills: readonly (string | null | undefined)[], data: GunryakuTable = GUNRYAKU): number[] {
  const hero = heroKey ? data.heroes[heroKey] : undefined
  if (!hero) return []
  const held = slotSkills.map((key) => tuoSkill(key, data)).filter((s) => s?.learner === heroKey).map((s) => s!.id)
  const rest = picks.filter((id) => !(id in data.skills))
  return held.length ? [...rest.filter((id) => !hero.special.includes(id)), ...new Set(held)] : rest
}

/** The picks' names as the engine reads them (zh-hant), in order. */
export const gunryakuNames = (picks: readonly number[], data: GunryakuTable = GUNRYAKU): string[] =>
  picks.map((id) => data.skills[id]?.name ?? data.options[id]?.name).filter((n): n is string => !!n)

/** A pick that changes a skill: its option and how. */
export interface SkillChange {
  id: number
  name: string
  name_jp: string
  text: string
  commander: boolean
  rate: number
}

/**
 * What the hero's picks change on one of its skills: `own` for its own skill, else a taught one. A pick counts when it
 * names that kind of skill and, if it names a type, the skill is of that type. `rate`: the points the picks add.
 */
export function skillChanges(picks: readonly number[], skill: { type?: string } | null | undefined, own: boolean, data: GunryakuTable = GUNRYAKU): { rate: number; changes: SkillChange[] } {
  if (!skill) return { rate: 0, changes: [] }
  const changes = picks.flatMap((id): SkillChange[] => {
    const o = data.options[id]
    const mod = o?.skill
    if (!o || !mod || mod.of !== (own ? 'own' : 'taught') || (mod.type && mod.type !== skill.type)) return []
    return [{ id, name: o.name, name_jp: o.name_jp, text: o.text, commander: mod.part === 'commander', rate: mod.rate ?? 0 }]
  })
  return { rate: changes.reduce((sum, c) => sum + c.rate, 0), changes }
}

/** A shown rate ("40%") raised by `points`, capped at 100%; the rate as is when it is not one percentage. */
export function raisedRate(rate: string, points: number): string {
  const m = /^(\d+(?:\.\d+)?)%$/.exec(rate.trim())
  return m && points ? `${Math.min(100, Number(m[1]) + points)}%` : rate
}
