// 主義 (`<p>_is`) is picked on the paid site, which reads and writes the same saves. This site shows none of it and must
// hand it back as it came, on every way a team is written, and never on another hero than the one it was picked for.
import { describe, expect, it } from 'vitest'
import heroesData from '../../.build/heroes.json'
import skillsData from '../../.build/skills.json'
import { hydrateShare } from '../components/preview/hydrateShare'
import type { Hero, Skill } from '../composables/useData'
import { makeTeam, useLineups, type Lineup } from '../composables/useLineups'
import type { ShareableLineup } from '../constants/gameData'
import { clearHeroSlot, setRoleHero, snapshotTeam, withCanonicalViceOrder } from './lineup'
import { hydrateShareableGroups, hydrateShareableTeam, makeSerializer } from './lineupSerialize'
import { fillStoredTeam } from './storedTeam'
import { applyConflictResolution } from './teamConflicts'

const heroes = heroesData as unknown as Hero[]
const skills = skillsData as unknown as Skill[]
const deps = { heroes, skills }
const { serializeLineup } = makeSerializer(deps)
const [A, B, C, D] = heroes
const isOf = (l: ShareableLineup) => [l.m_is, l.v1_is, l.v2_is]
const isKeys = (l: ShareableLineup) => Object.keys(l).filter((k) => k.endsWith('_is'))

const plain = (): Lineup => {
  const t = makeTeam(0)
  setRoleHero(t.main, A)
  setRoleHero(t.vice1, B)
  setRoleHero(t.vice2, C)
  return t
}
/** As the paid site saves it. */
const saved = (): ShareableLineup => ({ ...serializeLineup(plain()), m_is: 1147, v1_is: 1001, v2_is: 1135 })
const loaded = (): Lineup => hydrateShareableTeam(saved(), 0, deps).team

describe('a saved 主義', () => {
  it('comes back from a load and a save, on every role', () => {
    expect(isOf(serializeLineup(loaded()))).toEqual([1147, 1001, 1135])
    const [group] = hydrateShareableGroups([{ id: 'f_1', name: 'g', teams: [saved()] }], deps, [])
    expect(isOf(serializeLineup(group.teams[0]))).toEqual([1147, 1001, 1135])
  })

  it('a team without one is written as before, with no key for it', () => {
    const before = serializeLineup(plain())
    expect(isKeys(before)).toEqual([])
    expect(JSON.stringify(serializeLineup(hydrateShareableTeam(before, 0, deps).team))).toBe(JSON.stringify(before))
  })

  it('what is no id is not kept', () => {
    for (const bad of [0, -1, 1.5, '1147', null, {}]) {
      expect(isKeys(serializeLineup(hydrateShareableTeam({ ...saved(), m_is: bad as never }, 0, deps).team))).toEqual(['v1_is', 'v2_is'])
    }
  })

  it('goes with a copied, a previewed and imported, and a stored team', () => {
    const want = [1147, 1001, 1135]
    expect(isOf(serializeLineup(snapshotTeam(loaded())))).toEqual(want)
    expect(isOf(serializeLineup(hydrateShare({ lineups: [saved()] }, deps).team!))).toEqual(want)
    expect(isOf(serializeLineup(fillStoredTeam(snapshotTeam(loaded()), deps)))).toEqual(want)
    const old = snapshotTeam(plain()) as unknown as Record<string, Record<string, unknown>>
    for (const role of ['main', 'vice1', 'vice2']) delete old[role].ism
    expect(isKeys(serializeLineup(fillStoredTeam(old, deps)))).toEqual([])
  })

  it('moves with its hero when roles are swapped or the vices are reordered', () => {
    const byHero = (t: Lineup) => Object.fromEntries([t.main, t.vice1, t.vice2].map((r) => [r.hero!.name, r.ism]))
    const want = byHero(loaded())
    expect(byHero(withCanonicalViceOrder(loaded()))).toEqual(want)
    const { addTeamFromSnapshot, currentLineup, swapRoles } = useLineups()
    expect(addTeamFromSnapshot(loaded())).toBe(true)
    swapRoles('main', 'vice2')
    expect(currentLineup.value.main.hero!.name).toBe(C.name)
    expect(byHero(currentLineup.value)).toEqual(want)
  })

  it('leaves with its hero: replaced, removed, removed then another put in, or taken out by an import conflict', () => {
    const replaced = loaded()
    setRoleHero(replaced.main, D)
    expect(isOf(serializeLineup(replaced))).toEqual([undefined, 1001, 1135])
    expect(replaced.main.stats).toMatchObject(D.stats!)

    const removed = loaded()
    clearHeroSlot(removed.main)
    expect(isOf(serializeLineup(removed))).toEqual([undefined, 1001, 1135])
    setRoleHero(removed.main, D)
    expect(isOf(serializeLineup(removed))).toEqual([undefined, 1001, 1135])

    const incoming = loaded()
    applyConflictResolution(incoming, [plain()], 'leave-empty')
    expect(isKeys(serializeLineup(incoming))).toEqual([])
    const unknown = hydrateShareableTeam({ ...saved(), m: 'no such hero' }, 0, deps).team
    expect(isOf(serializeLineup(unknown))).toEqual([undefined, 1001, 1135])
  })

  it('the same hero picked again keeps it', () => {
    const t = loaded()
    setRoleHero(t.main, A)
    expect(t.main.ism).toBe(1147)
  })
})
