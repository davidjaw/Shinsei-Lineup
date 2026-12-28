// A saved team keeps its free points, not its stats: a hero whose base changes keeps the points on the new base.
import { describe, expect, it } from 'vitest'
import type { Hero } from '../composables/useData'
import type { ShareableLineup } from '../constants/gameData'
import { hydrateShareableTeam, makeSerializer } from './lineupSerialize'

const K = ['lea', 'val', 'int', 'pol', 'cha', 'spd'] as const
const st = (...v: number[]) => Object.fromEntries(K.map((k, i) => [k, v[i]!])) as Record<(typeof K)[number], number>
const hero = (name: string, stats: Record<string, number>, name_jp = name) => ({ name, name_jp, rarity: 5, cost: 6, stats, traits: [] }) as unknown as Hero

// 立花誾千代 統率 163 → 150, 山本勘助 魅力 113 → 162 and 政務 97 → 112, 伊達政宗 x.5 → whole, 前田慶次 統率 127 → 145 (already today's).
const GINCHIYO = hero('立花誾千代', st(150, 201, 137, 110, 139, 111))
const KANSUKE = hero('山本勘助', st(155, 103, 225, 112, 162, 117))
const MASAMUNE = hero('伊達政宗', st(189, 185, 185, 199, 170, 117))
const KEIJI = hero('前田慶次', st(145, 207, 132, 52, 86, 123))
const NEWCOMER = hero('新武將', st(100, 110, 120, 130, 140, 150))
const SUZUKI = hero('鈴木佐大夫', st(152, 180, 157, 100, 150, 104))
const deps = { heroes: [SUZUKI, GINCHIYO, KANSUKE, MASAMUNE, KEIJI, NEWCOMER], skills: [] }
const read = (l: Record<string, unknown>) => hydrateShareableTeam({ m_bt: 0, ...l } as ShareableLineup, 0, deps).team.main.stats

describe('stats saved before the points', () => {
  it('give the points over the base of their time, on today\'s base', () => {
    expect(read({ m: '立花誾千代', m_st: st(163, 251, 137, 110, 139, 111) })).toEqual(st(150, 251, 137, 110, 139, 111))
    expect(read({ m: '山本勘助', m_st: st(155, 103, 275, 97, 113, 117) })).toEqual(st(155, 103, 275, 112, 162, 117))
    expect(read({ m: '伊達政宗', m_st: st(190, 236.5, 187, 200.5, 171, 118) })).toEqual(st(189, 235, 185, 199, 170, 117))
  })
  it('with no point spent stay without points', () => {
    expect(read({ m: '立花誾千代', m_st: st(163, 201, 137, 110, 139, 111) })).toEqual(GINCHIYO.stats)
  })
  it('from an older base still (前田慶次 before 2026-11-11), or on today\'s', () => {
    expect(read({ m: '前田慶次', m_st: st(127, 257, 132, 52, 86, 123) })).toEqual(st(145, 257, 132, 52, 86, 123))
    expect(read({ m: '前田慶次', m_st: st(145, 257, 132, 52, 86, 123) })).toEqual(st(145, 257, 132, 52, 86, 123))
    expect(read({ m: '新武將', m_st: st(100, 110, 170, 130, 140, 150) })).toEqual(st(100, 110, 170, 130, 140, 150))
  })
  it('of a hero that had no stats then (100 each)', () => {
    expect(read({ m: '鈴木佐大夫', m_st: st(100, 150, 100, 100, 100, 100) })).toEqual(st(152, 230, 157, 100, 150, 104))
  })
  it('that spend more than the hero has keep their points', () => {
    expect(read({ m: '立花誾千代', m_st: st(163, 301, 137, 110, 139, 111) })).toEqual(st(150, 301, 137, 110, 139, 111))
  })
})

describe('a side a simulation ran (it has a 兵種, and stats alone)', () => {
  it('is read on today\'s base first, on the older one when that cannot be', () => {
    expect(read({ tt: '弓兵', m: '立花誾千代', m_st: st(163, 238, 137, 110, 139, 111) })).toEqual(st(163, 238, 137, 110, 139, 111))
    expect(read({ tt: '弓兵', m: '立花誾千代', m_st: st(163, 251, 137, 110, 139, 111) })).toEqual(st(150, 251, 137, 110, 139, 111))
  })
})

describe('<p>_pt', () => {
  const { serializeLineup } = makeSerializer(deps)
  const saved = () => serializeLineup(hydrateShareableTeam({ m: '立花誾千代', m_bt: 0, m_st: st(163, 251, 137, 110, 139, 111) } as ShareableLineup, 0, deps).team)

  it('is written beside the stats, and only for a hero', () => {
    expect(saved()).toMatchObject({ m_pt: { val: 50 }, m_st: st(150, 251, 137, 110, 139, 111) })
    expect(Object.keys(saved()).filter((k) => k.endsWith('_pt'))).toEqual(['m_pt'])
  })
  it('wins over the stats, whatever the base is by then', () => {
    const moved = { heroes: [hero('立花誾千代', st(90, 91, 92, 93, 94, 95))], skills: [] }
    expect(hydrateShareableTeam(saved(), 0, moved).team.main.stats).toEqual(st(90, 141, 92, 93, 94, 95))
  })
  it('of nonsense gives no points', () => {
    expect(read({ m: '新武將', m_pt: { val: 'x', int: -5, lea: Number.NaN, cha: 3 } })).toEqual(st(100, 110, 120, 130, 143, 150))
  })
  it('makes a second save the same as the first', () => {
    expect(serializeLineup(hydrateShareableTeam(saved(), 0, deps).team)).toEqual(saved())
  })
})
