// Pure serialize + restore helpers shared by:
//   - share-link export / import (LineupBuilder.vue)
//   - localStorage autosave (useGroupPersistence.ts)
//   - 5-min OAuth recovery snapshot (LineupBuilder.vue snapshotForRecovery)
//
// Lives outside any composable so the same code path serializes/restores
// regardless of caller, and so the healing-pass behaviour (soft-null on
// unresolved JP keys) is enforced everywhere — not just in one codepath.

import type { Hero, Skill } from '../composables/useData'
import {
  emptyRole,
  makeTeam,
  type Lineup,
  type RoleData,
  type BingxueActive,
} from '../composables/useLineups'
import { findHeroByKey, findSkillByKey } from './catalogLookup'
import { freePointsTotal } from './freePoints'
import { normalizeGunryaku } from './gunryaku'
import { restoredStats, savedPoints } from './savedPoints'
import { DEFAULT_GROUP_NAME, MAX_TEAMS_PER_GROUP } from '../types/group'
import type { IncomingGroup, WorkspaceIncoming } from '../composables/useGroups'
import {
  CATALOG_MODES,
  type CatalogMode,
  type ShareableBingxue,
  type ShareableData,
  type ShareableGroup,
  type ShareableLineup,
  type ShareableWorkspace,
} from '../constants/gameData'

export interface SerializeDeps {
  heroes: Hero[]
  skills: Skill[]
}

// "Empty" in serialized form mirrors useLineups.isEmptyTeam: a team is
// empty when none of the three roles has a hero key set. Skills / stats /
// breakthrough / bingxue without a hero have no game meaning and are
// effectively dead weight in merge/preview displays.
export const isEmptyShareableLineup = (l: ShareableLineup): boolean =>
  !l.m && !l.v1 && !l.v2

const SKILL_KEYS = ['m_s1', 'm_s2', 'v1_s1', 'v1_s2', 'v2_s1', 'v2_s2'] as const

// Holds nothing anyone made, a name included: as a new group is, or as a reset
// leaves it. A hero-less team under a chosen name is still someone's work.
export const isUntouchedShareableGroup = (g: { name: string; teams: ShareableLineup[] }): boolean =>
  g.name === DEFAULT_GROUP_NAME && g.teams.every((t, i) =>
    isEmptyShareableLineup(t)
    && SKILL_KEYS.every((key) => !t[key])
    && t.name === makeTeam(i).name)

/** A saved 主義 as it came: this site has no table to check it against. */
export const readIsm = (value: unknown): number | null =>
  Number.isSafeInteger(value) && (value as number) > 0 ? (value as number) : null

const serializeBx = (bx: BingxueActive): ShareableBingxue => ({
  d: bx.direction,
  m: bx.major,
  n: bx.minors.map((mi) => ({ n: mi.name, l: mi.level })),
})

/** `<p>_pt`, for a hero whose base is known. Written with no point given too (`{}`): that says the stats hold none. */
const pointsKey = (r: RoleData, prefix: string): Record<string, unknown> => {
  const points = r.hero ? savedPoints(r.hero, r.stats) : null
  return points ? { [`${prefix}_pt`]: points } : {}
}

// Factory: returns serializers bound to a heroes/skills lookup. Caller passes
// the current data refs (e.g. from useData) — the maps are built once and
// reused across all roles in a save round.
export function makeSerializer(deps: SerializeDeps) {
  const heroChtToJp = new Map(deps.heroes.map((h) => [h.name, h.name_jp]))
  const skillChtToJp = new Map(deps.skills.map((s) => [s.name, s.name_jp]))

  const toJpHero = (cht?: string): string | undefined =>
    cht ? heroChtToJp.get(cht) ?? cht : undefined
  const toJpSkill = (cht?: string): string | undefined =>
    cht ? skillChtToJp.get(cht) ?? cht : undefined

  const serializeRole = (
    r: RoleData,
    prefix: 'm' | 'v1' | 'v2',
  ): Partial<ShareableLineup> =>
    ({
      [prefix]: toJpHero(r.hero?.name),
      [`${prefix}_s1`]: toJpSkill(r.skill1?.name),
      [`${prefix}_s2`]: toJpSkill(r.skill2?.name),
      [`${prefix}_st`]: r.stats,
      ...pointsKey(r, prefix),
      [`${prefix}_bt`]: r.breakthrough,
      [`${prefix}_bx`]: serializeBx(r.bingxue),
      // 時勢武英 only when picked, so a lineup without them encodes byte-identically to before.
      ...(r.gunryaku?.length ? { [`${prefix}_gr`]: [...r.gunryaku] } : {}),
      ...(r.hero && r.ism ? { [`${prefix}_is`]: r.ism } : {}),
    }) as Partial<ShareableLineup>

  const serializeLineup = (l: Lineup): ShareableLineup => ({
    name: l.name,
    ...serializeRole(l.main, 'm'),
    ...serializeRole(l.vice1, 'v1'),
    ...serializeRole(l.vice2, 'v2'),
  })

  return { toJpHero, toJpSkill, serializeLineup }
}

// Tracks JP keys that failed to resolve during a restore. Aggregated so the
// caller can surface a single "N entries cleared" toast instead of per-slot
// spam. We don't carry the kind (hero/skill) — the user-facing message is
// the same either way and the field name (e.g. `hero:某太郎`) survives the
// dedupe via the prefix.
export interface RestoreReport {
  /** Prefixed JP keys, e.g. `hero:山縣昌景` or `skill:武田之赤備` */
  healed: string[]
  /** The active group index found in the blob, if any. Caller decides
   *  whether/when to apply it (after replaceGroups has run). */
  activeIndex: number | null
}

const mintWorkspaceGroupId = (mode: CatalogMode): string =>
  `${mode === 'free' ? 'f_' : 'i_'}g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`

export const blobHasTeams = (data: ShareableData): boolean => {
  if (data.workspaces) {
    return CATALOG_MODES.some((m) => (data.workspaces?.[m]?.groups?.length ?? 0) > 0)
  }
  return !!(data.groups && data.groups.length > 0) || !!(data.lineups && data.lineups.length > 0)
}

export const blobHasInventory = (data: ShareableData): boolean =>
  !!(data.inv_h && data.inv_h.length > 0)
  || !!(data.inv_s && data.inv_s.length > 0)
  || !!(data.inventory && data.inventory.length > 0)

// Flatten v5 workspaces (or legacy top-level groups) into one list. Used by
// cloud push, merge-dialog previews, and any caller that wants "all groups
// in this blob" without caring which mode they belong to.
export const shareableGroupsInBlob = (data: ShareableData): ShareableGroup[] => {
  if (data.workspaces) {
    return CATALOG_MODES.flatMap((m) => data.workspaces?.[m]?.groups ?? [])
  }
  return data.groups ?? []
}

// Groups a user-facing import should apply to the *current* mode. Prefers
// the matching v5 workspace, then legacy `groups` / `lineups`. Never falls
// back to the other workspace — empty current mode stays empty.
export const shareableGroupsForMode = (
  data: ShareableData,
  mode: CatalogMode,
): ShareableGroup[] => {
  const own = data.workspaces?.[mode]?.groups
  if (own && own.length > 0) return own
  if (data.groups && data.groups.length > 0) return data.groups
  if (data.lineups && data.lineups.length > 0) {
    return [{ name: '匯入的編組', teams: data.lineups }]
  }
  return []
}

// Per-role hydrate with healing. Mutates `role` in place.
//
// Behaviour:
//   - hero key absent/empty (JSON drops empty-hero keys) → reset entire
//     role to emptyRole(), skip remaining fields. Same ghost-data outcome
//     as an unresolved hero if leftover occupant fields were kept.
//   - hero JP key fails to resolve → reset entire role to emptyRole(), skip
//     remaining fields. Prevents the legacy bug where a null hero kept the
//     previous occupant's skills/stats/breakthrough/bingxue, which then
//     surfaced as "ghost data" in the UI.
//   - skill JP key fails → null that skill slot only, record the JP key.
//   - stats is shallow-copied so dual hydrate never shares the same object.
//   - breakthrough / bingxue are copied as-is when present.
const restoreRoleInto = (
  prefix: string,
  role: RoleData,
  l: ShareableLineup,
  deps: SerializeDeps,
  report: string[],
): void => {
  const safeL = l as unknown as Record<string, unknown>

  const hName = safeL[prefix] as string | undefined
  if (!hName) {
    Object.assign(role, emptyRole())
    return
  }

  const h = findHeroByKey(deps.heroes, hName)
  if (h) {
    role.hero = h
  } else {
    report.push(`hero:${hName}`)
    // Reset the whole role — see comment above.
    Object.assign(role, emptyRole())
    return
  }

  const s1Name = safeL[`${prefix}_s1`] as string | undefined
  if (s1Name) {
    const s = findSkillByKey(deps.skills, s1Name)
    if (s) role.skill1 = s
    else {
      report.push(`skill:${s1Name}`)
      role.skill1 = null
    }
  }

  const s2Name = safeL[`${prefix}_s2`] as string | undefined
  if (s2Name) {
    const s = findSkillByKey(deps.skills, s2Name)
    if (s) role.skill2 = s
    else {
      report.push(`skill:${s2Name}`)
      role.skill2 = null
    }
  }

  const bt = safeL[`${prefix}_bt`]
  if (typeof bt === 'number') role.breakthrough = Math.max(0, Math.min(5, bt))

  // Points on today's base, not the stats as they were (saved-points). A side with a 兵種 is a simulation's: it has stats alone.
  const stats = restoredStats(h, { pt: safeL[`${prefix}_pt`], st: safeL[`${prefix}_st`] }, freePointsTotal(h, role.breakthrough), 'tt' in safeL)
  if (stats) role.stats = stats

  const bx = safeL[`${prefix}_bx`] as
    | { d?: string; m?: string; n?: { n: string; l: number }[] }
    | undefined
  if (bx?.d) {
    role.bingxue = {
      direction: bx.d as BingxueActive['direction'],
      major: bx.m ?? null,
      minors: Array.isArray(bx.n)
        ? bx.n.map((mi) => ({ name: mi.n, level: mi.l as 1 | 2 }))
        : [],
    }
  }

  // 時勢武英: only what the hero's table allows (a pick the table dropped goes quietly, as an unchecked minor would).
  role.gunryaku = normalizeGunryaku(h.name_jp, safeL[`${prefix}_gr`] as unknown[] | undefined)
  role.ism = readIsm(safeL[`${prefix}_is`])
}

// Build a fresh Lineup from a ShareableLineup. Used by the v3/v4 groups
// envelope path which wipes-and-replaces the active group via replaceGroups.
const buildTeamFromShareable = (
  l: ShareableLineup,
  idx: number,
  deps: SerializeDeps,
  report: string[],
): Lineup => {
  const team = makeTeam(idx)
  if (l.name) team.name = l.name
  restoreRoleInto('m', team.main, l, deps, report)
  restoreRoleInto('v1', team.vice1, l, deps, report)
  restoreRoleInto('v2', team.vice2, l, deps, report)
  return team
}

// Public wrapper for the import flows (share-link, cross-group). Returns
// the rebuilt Lineup alongside the deduped healing report so callers can
// surface a "N entries auto-cleared" toast without having to manage the
// report array themselves. The full applyBlobToState path is too broad
// for these flows — it wipes the active group via replaceGroups, whereas
// importers want to append a single team or build a list of teams to
// stitch into the existing groups[].
export const hydrateShareableTeam = (
  l: ShareableLineup,
  idx: number,
  deps: SerializeDeps,
): { team: Lineup; healed: string[] } => {
  const report: string[] = []
  const team = buildTeamFromShareable(l, idx, deps, report)
  return { team, healed: Array.from(new Set(report)) }
}

// Rebuild a mapped team from empty and assign onto the existing array slot
// (used by the v1/v2 path and the v3 1-group/1-team overlay). The share is
// the source of truth for that team — merging into the previous occupant's
// RoleData objects left omitted vice slots as ghosts. Extra local teams
// past the share length are left as-is.
const hydrateTeamInPlace = (
  target: Lineup,
  l: ShareableLineup,
  idx: number,
  deps: SerializeDeps,
  report: string[],
): void => {
  const rebuilt = buildTeamFromShareable(l, idx, deps, report)
  target.name = rebuilt.name
  target.main = rebuilt.main
  target.vice1 = rebuilt.vice1
  target.vice2 = rebuilt.vice2
}

// Inventory restore — converts JP keys back to CHT names. Drops keys that
// fail to resolve entirely (legacy null/empty entries from old Supabase
// rows). Returned strings are CHT names suitable for direct assignment to
// ownedHeroes/ownedSkills.
const toChtArray = <T extends { name: string }>(
  arr: string[],
  finder: (k: string) => T | undefined,
): string[] => arr.map((k) => finder(k)?.name ?? k).filter(Boolean)

export const hydrateShareableGroups = (
  groups: ShareableGroup[],
  deps: SerializeDeps,
  report: string[],
): IncomingGroup[] =>
  groups.map((g) => {
    const teams = (g.teams || [])
      .slice(0, MAX_TEAMS_PER_GROUP)
      .map((l, i) => buildTeamFromShareable(l, i, deps, report))
    if (teams.length === 0) teams.push(makeTeam(0))
    return { id: g.id, name: g.name || '預設', teams }
  })

// v4→v5: copy the single group list into BOTH workspaces. Inventory keeps
// the original ids so existing cloud (user_id, client_id) rows keep
// PATCHing; free gets freshly minted `f_` ids so the unique index does
// not collide. Users currently see the same board in both filters —
// copy-then-diverge is less surprising than emptying one side.
export const wrapV4AsV5 = (data: ShareableData): ShareableData => {
  if (data.workspaces) return { ...data, v: 5 }
  const groups = data.groups ?? []
  const idx = typeof data.active_group_index === 'number' ? data.active_group_index : 0
  const cloneGroup = (g: ShareableGroup, mintFreeId: boolean): ShareableGroup => {
    const cloned = structuredClone(g)
    cloned.id = mintFreeId ? mintWorkspaceGroupId('free') : g.id
    cloned.teams = cloned.teams ?? []
    return cloned
  }
  const workspaces: Record<CatalogMode, ShareableWorkspace> = {
    inventory: {
      active_group_index: idx,
      groups: groups.map((g) => cloneGroup(g, false)),
    },
    free: {
      active_group_index: idx,
      groups: groups.map((g) => cloneGroup(g, true)),
    },
  }
  return { ...data, v: 5, workspaces }
}

// State refs that applyBlobToState mutates. Passing them as deps keeps this
// module pure — no module-level singletons, no useX() calls inside.
export interface ApplyBlobDeps extends SerializeDeps {
  ownedHeroes: { value: string[] }
  ownedSkills: { value: string[] }
  lineups: Lineup[]
  ensureTeamCount: (target: number) => void
  replaceGroups: (groups: IncomingGroup[]) => void
  replaceAllWorkspaces?: (incoming: Record<CatalogMode, WorkspaceIncoming>) => void
  activeMode?: CatalogMode
}

export type ApplyBlobScope = 'active' | 'all'

// Overlay share teams onto the active group's existing slots. Grows an
// empty group via ensureTeamCount; never shrinks or renames the group.
const overlayTeamsInPlace = (
  teams: ShareableLineup[],
  deps: ApplyBlobDeps,
  report: string[],
): void => {
  if (teams.length === 0) return
  deps.ensureTeamCount(teams.length)
  teams.forEach((l, i) => {
    if (i >= deps.lineups.length) return
    hydrateTeamInPlace(deps.lineups[i], l, i, deps, report)
  })
}

const applyInventory = (data: ShareableData, deps: ApplyBlobDeps): void => {
  if (data.inventory) {
    deps.ownedHeroes.value = toChtArray(data.inventory, (k) =>
      findHeroByKey(deps.heroes, k),
    )
  }
  if (data.inv_h) {
    deps.ownedHeroes.value = toChtArray(data.inv_h, (k) =>
      findHeroByKey(deps.heroes, k),
    )
  }
  if (data.inv_s) {
    deps.ownedSkills.value = toChtArray(data.inv_s, (k) =>
      findSkillByKey(deps.skills, k),
    )
  }
}

const applyGroupsToActive = (
  groups: ShareableGroup[],
  deps: ApplyBlobDeps,
  report: string[],
): void => {
  const incoming = hydrateShareableGroups(groups, deps, report)
  if (incoming.length === 0) return
  deps.replaceGroups(incoming)
}

// Top-level restore. `scope: 'all'` (autosave / cloud / OAuth) writes both
// workspaces; `scope: 'active'` (share-link / dialog import) writes only
// the currently selected mode and never wipes the other.
export const applyBlobToState = (
  data: ShareableData,
  deps: ApplyBlobDeps,
  opts?: { scope?: ApplyBlobScope },
): RestoreReport => {
  const report: string[] = []
  const scope: ApplyBlobScope = opts?.scope ?? 'active'

  applyInventory(data, deps)

  if (scope === 'all' && deps.replaceAllWorkspaces && (data.workspaces || (data.groups && data.groups.length > 0))) {
    const v5 = wrapV4AsV5(data)
    const incoming = {} as Record<CatalogMode, WorkspaceIncoming>
    for (const mode of CATALOG_MODES) {
      const ws = v5.workspaces?.[mode]
      incoming[mode] = {
        groups: hydrateShareableGroups(ws?.groups ?? [], deps, report),
        currentGroupIndex: ws?.active_group_index ?? 0,
        currentTeamIndex: ws?.active_team_index ?? 0,
      }
    }
    deps.replaceAllWorkspaces(incoming)
    return {
      healed: Array.from(new Set(report)),
      activeIndex: incoming[deps.activeMode ?? 'free']?.currentGroupIndex ?? 0,
    }
  }

  const mode = deps.activeMode ?? 'free'
  const groupsForActive = data.workspaces
    ? shareableGroupsForMode(data, mode)
    : (data.groups ?? [])
  const singleGroupTeams = groupsForActive.length === 1
    ? (groupsForActive[0].teams ?? [])
    : null
  if (singleGroupTeams && singleGroupTeams.length === 1) {
    // v3 分享全部 of a 1-team group (and any 1-group/1-team envelope):
    // overlay that team onto slot 0 like v2. Do not replaceGroups — extra
    // local teams and the local group name stay. Multi-team / multi-group
    // blobs still wipe-and-replace (real 編組 backup).
    overlayTeamsInPlace(singleGroupTeams, deps, report)
  } else if (groupsForActive.length > 0) {
    applyGroupsToActive(groupsForActive, deps, report)
  } else if (!data.workspaces && data.lineups && data.lineups.length > 0) {
    // v1/v2 — overlay mapped teams in the active group; extra local teams
    // are kept. Rebuild-from-empty so omitted roles do not merge.
    overlayTeamsInPlace(data.lineups, deps, report)
  }

  return {
    healed: Array.from(new Set(report)),
    activeIndex: data.workspaces
      ? (data.workspaces[mode]?.active_group_index ?? null)
      : (typeof data.active_group_index === 'number' ? data.active_group_index : null),
  }
}
