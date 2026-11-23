// PK3 時勢武英 picks that change a skill: which skill a pick reaches, the raised rate, the skill detail showing both,
// and the 武英 mark on a slot's skill rows. Element Plus is stubbed: its rendering is not what is under test.
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, defineComponent, h, nextTick, type App, type Component } from 'vue'
import { useData } from '../composables/useData'
import { raisedRate, skillChanges } from '../lib/gunryaku'
import LineupSlot from './LineupSlot.vue'
import SkillDetail from './SkillDetail.vue'

const ENLIGHTEN = 24502 // 領悟: own 主動 +4
const TRAIN = 24517 // 修行: own 突擊 +4
const STUDY = 24508 // 鑽研: taught 主動 +2
const ADVANCE = 24524 // 並進: own, the 大將 effect
const BELIEF = 24523 // 信念: own, text only
const CONFORM = 24520 // 順勢: own, text only (a normal of 十河一存)

const { heroes, skills } = useData()
const skill = (name: string) => skills.value.find((s) => s.name === name)!

const Passthrough = defineComponent({ setup: (_, { slots }) => () => h('div', Object.values(slots).map((slot) => slot?.())) })
const ElButton = defineComponent({ setup: (_, { slots }) => () => h('button', slots.default?.()) })
const STUBS: Record<string, Component> = { ElIcon: Passthrough, ElPopover: Passthrough, ElTooltip: Passthrough, ElSwitch: Passthrough, ElDialog: Passthrough, ElTabs: Passthrough, ElTabPane: Passthrough, ElButton }

let app: App | null = null
afterEach(() => {
  app?.unmount()
  app = null
})

const mount = async (view: Component, props: Record<string, unknown>) => {
  const root = document.createElement('div')
  app = createApp(view, props)
  for (const [name, stub] of Object.entries(STUBS)) app.component(name, stub)
  app.mount(root)
  await nextTick()
  return { root, byId: (id: string) => root.querySelector<HTMLElement>(`[data-testid="${id}"]`) }
}

describe('skillChanges', () => {
  it('reaches the own skill only when its type matches, and adds the rate', () => {
    const own = skill('信義貫徹') // 主動 40%
    expect(skillChanges([ENLIGHTEN, BELIEF], own, true)).toMatchObject({ rate: 4, changes: [{ id: ENLIGHTEN, rate: 4 }, { id: BELIEF, rate: 0 }] })
    expect(skillChanges([TRAIN], own, true)).toEqual({ rate: 0, changes: [] })
    expect(skillChanges([ENLIGHTEN], own, false)).toEqual({ rate: 0, changes: [] })
  })

  it('reaches a taught 主動 skill with 鑽研, marks a 大將 change, and ignores picks that change no skill', () => {
    const active = skills.value.find((s) => s.type === '主動' && !s.is_unique)!
    const assault = skills.value.find((s) => s.type === '突擊' && !s.is_unique)!
    expect(skillChanges([STUDY], active, false).rate).toBe(2)
    expect(skillChanges([STUDY], assault, false).changes).toEqual([])
    expect(skillChanges([ADVANCE], skill('信義貫徹'), true).changes[0]).toMatchObject({ commander: true })
    expect(skillChanges([24521], skill('信義貫徹'), true).changes).toEqual([]) // 勤學·武勇: a stat
    expect(skillChanges([ENLIGHTEN], null, true)).toEqual({ rate: 0, changes: [] })
  })
})

describe('raisedRate', () => {
  it('raises a percentage, caps at 100%, and keeps anything else as is', () => {
    expect(raisedRate('40%', 4)).toBe('44%')
    expect(raisedRate('98%', 4)).toBe('100%')
    expect(raisedRate('40%', 0)).toBe('40%')
    expect(raisedRate('—', 4)).toBe('—')
  })
})

describe('SkillDetail with picks', () => {
  it('shows the raised rate at max level and each pick under the text', async () => {
    const own = skill('信義貫徹')
    const page = await mount(SkillDetail, { skill: own, maxLevel: true, changes: skillChanges([ENLIGHTEN, ADVANCE], own, true) })
    expect(page.byId('skill-rate-raised')?.textContent).toBe('44%')
    const list = page.byId('skill-gunryaku')!.textContent!
    expect(list).toContain('時勢武英的改變')
    expect(list).toContain('領悟')
    expect(list).toContain('並進（大將技）')
  })

  it('shows neither without picks, and no raised rate at level 1', async () => {
    const own = skill('信義貫徹')
    expect((await mount(SkillDetail, { skill: own, maxLevel: true })).byId('skill-rate-raised')).toBeNull()
    expect((await mount(SkillDetail, { skill: own, maxLevel: true })).byId('skill-gunryaku')).toBeNull()
    expect((await mount(SkillDetail, { skill: own, maxLevel: false, changes: skillChanges([ENLIGHTEN], own, true) })).byId('skill-rate-raised')).toBeNull()
  })
})

describe('the 武英 mark on skill rows', () => {
  const sogo = () => heroes.value.find((h) => h.name_jp === '十河一存')!
  const slot = (props: Record<string, unknown>) => {
    const hero = sogo()
    return mount(LineupSlot, { title: '大將', role: 'main', hero, stats: { ...hero.stats }, gameSeason: 'PK3', gameSeasonMark: null, ...props })
  }

  it('marks the own skill a pick changes, naming the picks, and lists them in its detail', async () => {
    const page = await slot({ gunryaku: [CONFORM] })
    expect(page.byId('gunryaku-mark-unique')?.getAttribute('title')).toBe('時勢武英改變了這個戰法：順勢')
    expect(page.byId('skill-gunryaku')?.textContent).toContain('順勢')
  })

  it('marks a taught 主動 skill with 鑽研, and nothing without picks', async () => {
    const active = skills.value.find((s) => s.type === '主動' && !s.is_unique)!
    const picked = await slot({ gunryaku: [STUDY], skill1: active })
    expect(picked.byId('gunryaku-mark-1')?.getAttribute('title')).toBe('時勢武英改變了這個戰法：鑽研')
    expect(picked.byId('gunryaku-mark-unique')).toBeNull()
    app!.unmount()
    const none = await slot({ skill1: active })
    expect(none.byId('gunryaku-mark-1')).toBeNull()
    expect(none.byId('gunryaku-mark-unique')).toBeNull()
  })
})
