// Lineup-shape utility helpers shared across composables and components.
// Kept dependency-free (no Vue, no Supabase) so it can be imported anywhere
// without ordering hazards.

import { defaultStats, type Lineup, type RoleData } from '../composables/useLineups'
import type { Hero, Skill } from '../composables/useData'
import { skillIdentity, syncTuoPicks, tuoSkill } from './gunryaku'

export type SkillSlot = 1 | 2
export type TeamRole = 'main' | 'vice1' | 'vice2'

/** The six learned-skill slots in the order the builder fills them. */
export const SKILL_SLOT_SEQUENCE: readonly { r: TeamRole; s: SkillSlot }[] = [
  { r: 'main', s: 1 }, { r: 'main', s: 2 },
  { r: 'vice1', s: 1 }, { r: 'vice1', s: 2 },
  { r: 'vice2', s: 1 }, { r: 'vice2', s: 2 },
]

const skillKey = (skill: Skill | null | undefined): string | undefined => skill?.name_jp || skill?.name

/** Whether `role` may carry `skill`: a 拓印 skill only on its own hero. */
export const mayCarry = (role: RoleData, skill: Skill | null | undefined): boolean => {
  const tuo = tuoSkill(skillKey(skill))
  return !tuo || role.hero?.name_jp === tuo.learner
}

/** The 拓印 picks follow the slots: a 拓印 skill in a slot is its hero's special pick (replacing the other special),
 *  and one no longer in a slot is no pick. The engine needs both together. */
export const syncTuoPick = (role: RoleData): void => {
  role.gunryaku = syncTuoPicks(role.hero?.name_jp, role.gunryaku ?? [], [role.skill1, role.skill2].map(skillKey))
}

/** Puts `skill` (or nothing) into a learned-skill slot, keeping the 拓印 pick with it. Every skill write goes here. */
export const setRoleSkill = (role: RoleData, slot: SkillSlot, skill: Skill | null): void => {
  if (slot === 1) role.skill1 = skill
  else role.skill2 = skill
  syncTuoPick(role)
}

/** Names of the skills in a duplicate 兵種 or 陣法 group (only one of each may be active per team), and of a 拓印
 *  skill with its base on the same team (the two count as one skill). */
export const conflictingSkills = (team: Lineup): Set<string> => {
  const buckets: Record<string, string[]> = { '兵種': [], '陣法': [] }
  const same = new Map<string, string[]>()
  for (const { r, s } of SKILL_SLOT_SEQUENCE) {
    const skill = s === 1 ? team[r].skill1 : team[r].skill2
    if (!skill) continue
    buckets[skill.type]?.push(skill.name)
    const id = skillIdentity(skillKey(skill)!)
    same.set(id, [...(same.get(id) ?? []), skill.name])
  }
  const tuoPairs = [...same.values()].filter((names) => new Set(names).size > 1)
  return new Set([...Object.values(buckets), ...tuoPairs].filter((names) => names.length > 1).flat())
}

/** Clear a slot the way its ✕ button does (LineupSlot.removeHero): the hero with its 戰法, 突破, 兵學, 時勢武英 and 主義. */
export const clearHeroSlot = (role: RoleData): void => {
  role.hero = null
  role.skill1 = null
  role.skill2 = null
  role.breakthrough = 0
  role.bingxue = { direction: null, major: null, minors: [] }
  role.gunryaku = []
  role.ism = null
}

/** Puts another hero into a slot: on its base stats, with nothing of the hero before it. The same hero changes nothing. */
export const setRoleHero = (role: RoleData, hero: Hero): void => {
  if (role.hero?.name === hero.name) return
  clearHeroSlot(role)
  role.hero = hero
  // defaultStats for any key the hero's data is missing.
  role.stats = { ...defaultStats, ...hero.stats }
}

/** Deep-clone a Lineup so callers can mutate the snapshot without aliasing
 *  reactive state (or the immutable team_blob coming back from Supabase).
 *  Uses JSON round-trip — fine for our blob shape (plain data, no Date /
 *  Map / Set fields), and consistent with how the existing
 *  ExportTeamToGroupDialog import path clones. */
export const snapshotTeam = (lineup: Lineup): Lineup =>
  JSON.parse(JSON.stringify(lineup)) as Lineup

/** Return the Lineup with vice1/vice2 swapped if needed so vice hero names
 *  appear in canonical (alphabetical) order. The variant hash already
 *  collapses vice positions; this ensures display order matches across
 *  every surface that renders the same logical variant, so column rhythm
 *  is stable from drawer header → sidebar → variant card.
 *
 *  The swap is structural (vice slots carry their full skill/兵學 bundle),
 *  not just name-level — same comparator as the server-side hash function
 *  to keep client + server in lockstep. */
export const withCanonicalViceOrder = (team: Lineup): Lineup => {
  const v1 = team.vice1.hero?.name ?? ''
  const v2 = team.vice2.hero?.name ?? ''
  if (v1 <= v2) return team
  return { ...team, vice1: team.vice2, vice2: team.vice1 }
}

/** The sorted (vice1, vice2) heroes for display surfaces that need the
 *  heroes alone without the rest of the lineup blob (e.g., the sidebar
 *  list, the variant drawer header). Returns null in slots without a hero
 *  so callers can render a placeholder uniformly. */
export const sortedViceHeroes = (team: Lineup | null | undefined) => {
  if (!team) return [null, null] as const
  const v1 = team.vice1?.hero ?? null
  const v2 = team.vice2?.hero ?? null
  const n1 = v1?.name ?? ''
  const n2 = v2?.name ?? ''
  return n1 <= n2 ? [v1, v2] as const : [v2, v1] as const
}
