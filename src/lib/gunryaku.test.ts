// PK3 時勢武英 (./gunryaku.ts) against the catalog, and on a team: the table's bounds, a 拓印 skill only on its learner
// with its special pick following the slots, the 拓印 and its base as one skill on a team, 提格's COST +1, and the
// save format (<p>_gr, absent when none, so a lineup without picks encodes as before).
import { describe, expect, it } from 'vitest'
import heroesData from '../../.build/heroes.json'
import skillsData from '../../.build/skills.json'
import type { Hero, Skill } from '../composables/useData'
import { computeTeamCost, makeTeam } from '../composables/useLineups'
import { hydrateShare } from '../components/preview/hydrateShare'
import { GUNRYAKU, gunryakuChoices, gunryakuCost, gunryakuNames, normalizeGunryaku, skillIdentity, syncTuoPicks, toggleGunryaku, tuoSkill } from './gunryaku'
import { clearHeroSlot, conflictingSkills, mayCarry, setRoleSkill } from './lineup'
import { hydrateShareableTeam, makeSerializer } from './lineupSerialize'

const H = heroesData as unknown as Hero[]
const S = [...(skillsData as unknown as Skill[]), ...Object.values(GUNRYAKU.skills).map((s) => s.row as unknown as Skill)]
const hero = (jp: string) => H.find((h) => h.name_jp === jp)!
const skill = (jp: string) => S.find((s) => s.name_jp === jp)!
const SOGO = '十河一存'
const TEIKAKU = 24518
const TUO = 20224 // 縱橫馳突·拓

describe('the 時勢武英 table', () => {
  it('names catalog heroes and skills, and every listed option has a text', () => {
    for (const key of Object.keys(GUNRYAKU.heroes)) expect(hero(key), key).toBeTruthy()
    for (const s of Object.values(GUNRYAKU.skills)) {
      expect(skill(s.name_jp), s.name).toBeTruthy()
      expect(skill(s.base), s.base).toBeTruthy()
      expect(hero(s.learner), s.learner).toBeTruthy()
      expect(skill(s.name_jp).learner).toBe(s.learner)
    }
    for (const [key, h] of Object.entries(GUNRYAKU.heroes)) {
      expect(gunryakuChoices(key)).toHaveLength(h.special.length + h.normal.length)
      for (const c of gunryakuChoices(key)) expect(c.skill ?? c.text, String(c.id)).toBeTruthy()
    }
  })

  it('keeps picks within the bounds: one special (the last), three normals (the first), own ids only, no repeats', () => {
    const { special, normal } = GUNRYAKU.heroes[SOGO]!
    expect(normalizeGunryaku(SOGO, [special[0], special[1]])).toEqual([special[1]])
    expect(normalizeGunryaku(SOGO, [...normal, normal[0]])).toEqual(normal.slice(0, 3))
    expect(normalizeGunryaku(SOGO, [99999, 'x', normal[0]])).toEqual([normal[0]])
    expect(normalizeGunryaku('織田信長', [normal[0]])).toEqual([])
  })

  it('toggles: a special replaces the other, a fourth normal is refused, a picked one comes off', () => {
    const { special, normal } = GUNRYAKU.heroes[SOGO]!
    expect(toggleGunryaku(SOGO, [special[0]!], special[1]!)).toEqual([special[1]])
    const three = normal.slice(0, 3)
    expect(toggleGunryaku(SOGO, three, normal[3]!)).toEqual(three)
    expect(toggleGunryaku(SOGO, three, normal[0]!)).toEqual(normal.slice(1, 3))
  })

  it('提格 adds one COST; names go out as the engine reads them', () => {
    expect(gunryakuCost([TEIKAKU])).toBe(1)
    expect(gunryakuNames([TEIKAKU, TUO])).toEqual(['提格', '縱橫馳突·拓'])
  })

  it('a 拓印 skill counts as its base', () => {
    expect(tuoSkill('縦横馳突・拓')?.learner).toBe(SOGO)
    expect(skillIdentity('縦横馳突・拓')).toBe('縦横馳突')
    expect(skillIdentity('縦横馳突')).toBe('縦横馳突')
  })

  it('the 拓印 pick follows the slots', () => {
    expect(syncTuoPicks(SOGO, [TEIKAKU], ['縦横馳突・拓'])).toEqual([TUO])
    expect(syncTuoPicks(SOGO, [TUO, 24515], [null, null])).toEqual([24515])
  })
})

describe('a team with 時勢武英', () => {
  const team = () => {
    const t = makeTeam(0)
    t.main.hero = hero(SOGO)
    return t
  }

  it('only its learner may carry a 拓印 skill; on it the special follows; base and 拓印 on one team conflict', () => {
    const t = team()
    const tuo = skill('縦横馳突・拓')
    expect(mayCarry(t.vice1, tuo)).toBe(false)
    expect(mayCarry(t.main, tuo)).toBe(true)
    t.main.gunryaku = [TEIKAKU]
    setRoleSkill(t.main, 1, tuo)
    expect(t.main.gunryaku).toEqual([TUO])
    t.vice1.hero = hero('山県昌景')
    setRoleSkill(t.vice1, 1, skill('縦横馳突'))
    expect(conflictingSkills(t)).toEqual(new Set([tuo.name, skill('縦横馳突').name]))
    setRoleSkill(t.main, 1, null)
    expect(t.main.gunryaku).toEqual([])
  })

  it('keeps the 兵種 / 陣法 conflicts as before', () => {
    const t = team()
    const [a, b] = S.filter((s) => s.type === '兵種')
    setRoleSkill(t.main, 1, a)
    setRoleSkill(t.main, 2, b)
    expect(conflictingSkills(t)).toEqual(new Set([a.name, b.name]))
  })

  it('提格 counts in the team COST; a cleared slot takes its picks along', () => {
    const t = team()
    const base = computeTeamCost(t)
    t.main.gunryaku = [TEIKAKU]
    expect(computeTeamCost(t)).toBe(base + 1)
    clearHeroSlot(t.main)
    expect(t.main.gunryaku).toEqual([])
    expect(computeTeamCost(t)).toBe(0)
  })

  it('saves as <p>_gr and reads back; a team without picks encodes as before', () => {
    const ser = makeSerializer({ heroes: H, skills: S })
    const t = team()
    expect(Object.keys(ser.serializeLineup(t)).filter((k) => k.endsWith('_gr'))).toEqual([])
    t.main.gunryaku = [TEIKAKU, 24515]
    const saved = ser.serializeLineup(t)
    expect(saved.m_gr).toEqual([TEIKAKU, 24515])
    expect(hydrateShareableTeam(saved, 0, { heroes: H, skills: S }).team.main.gunryaku).toEqual([TEIKAKU, 24515])
    expect(hydrateShareableTeam({ ...saved, m_gr: [TEIKAKU, 24524] }, 0, { heroes: H, skills: S }).team.main.gunryaku).toEqual([TEIKAKU])
    expect(hydrateShare({ lineups: [saved] }, { heroes: H, skills: S }).team?.main.gunryaku).toEqual([TEIKAKU, 24515])
  })

  it('reads an old link exactly as before: no picks, and the same blob back', () => {
    const ser = makeSerializer({ heroes: H, skills: S })
    const old = { name: '隊伍 1', m: SOGO, m_s1: '縦横馳突', m_st: { ...hero(SOGO).stats }, m_bt: 2, m_bx: { d: null, m: null, n: [] } }
    const { team: t } = hydrateShareableTeam(old, 0, { heroes: H, skills: S })
    expect(t.main.gunryaku).toEqual([])
    const again = ser.serializeLineup(t)
    expect(JSON.stringify(again)).toBe(JSON.stringify(ser.serializeLineup(hydrateShareableTeam(again, 0, { heroes: H, skills: S }).team)))
    expect(Object.keys(again).filter((k) => k.endsWith('_gr'))).toEqual([])
  })
})
