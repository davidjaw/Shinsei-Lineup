// A slot's 時勢武英 line: shown for a boosted hero under PK3, or elsewhere while picks are kept (then marked); its
// dialog's 拓印 special puts the skill into a slot of the hero, and dropping it takes the skill off. Element Plus is
// stubbed: its rendering is not what is under test.
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, defineComponent, h, nextTick, type App, type Component } from 'vue'
import { useData } from '../composables/useData'
import LineupSlot from './LineupSlot.vue'

const Passthrough = defineComponent({ setup: (_, { slots }) => () => h('div', Object.values(slots).map((slot) => slot?.())) })
const ElButton = defineComponent({ setup: (_, { slots }) => () => h('button', slots.default?.()) })
const STUBS: Record<string, Component> = { ElIcon: Passthrough, ElPopover: Passthrough, ElTooltip: Passthrough, ElSwitch: Passthrough, ElDialog: Passthrough, ElButton }

let app: App | null = null
afterEach(() => {
  app?.unmount()
  app = null
})

const { heroes, skills } = useData()
const sogo = () => heroes.value.find((h) => h.name_jp === '十河一存')!
const tuo = () => skills.value.find((s) => s.name_jp === '縦横馳突・拓')!

const mount = async (props: Record<string, unknown>) => {
  const root = document.createElement('div')
  const events: { gunryaku: number[][]; drop: [number, string][]; skill1: unknown[] } = { gunryaku: [], drop: [], skill1: [] }
  const hero = sogo()
  app = createApp(LineupSlot, {
    title: '大將', role: 'main', hero, stats: { ...hero.stats }, gameSeasonMark: null,
    ...props,
    'onUpdate:gunryaku': (v: number[]) => events.gunryaku.push(v),
    'onUpdate:skill1': (v: unknown) => events.skill1.push(v),
    onSkillDrop: (slot: number, s: { name: string }) => events.drop.push([slot, s.name]),
  })
  for (const [name, stub] of Object.entries(STUBS)) app.component(name, stub)
  app.mount(root)
  await nextTick()
  const byId = (id: string) => root.querySelector<HTMLElement>(`[data-testid="${id}"]`)
  return { root, events, byId }
}

describe('the 時勢武英 line', () => {
  it('shows under PK3 for a boosted hero, and not elsewhere until something is picked', async () => {
    expect((await mount({ gameSeason: 'PK3' })).byId('gunryaku')).not.toBeNull()
    app!.unmount()
    expect((await mount({ gameSeason: 'PK2' })).byId('gunryaku')).toBeNull()
    app!.unmount()
    const kept = await mount({ gameSeason: 'PK2', gunryaku: [24518], gameSeasonMark: { hero: false, skills: [], gunryaku: true } })
    expect(kept.byId('gunryaku-off')?.textContent).toContain('非 PK2')
    expect(kept.byId('gunryaku-picked')?.textContent).toContain('提格')
    expect(kept.byId('gunryaku-open')?.textContent).toContain('COST +1')
  })

  it('shows for no hero without a 時勢武英 table', async () => {
    const nobunaga = heroes.value.find((h) => h.name_jp === '織田信長')!
    expect((await mount({ gameSeason: 'PK3', hero: nobunaga, stats: { ...nobunaga.stats } })).byId('gunryaku')).toBeNull()
  })

  it('says its values are provisional', async () => {
    const page = await mount({ gameSeason: 'PK3' })
    expect(page.byId('gunryaku-provisional')?.textContent).toBe('含推估值：數值依截圖整理，PK3 戰報出來前都是暫定')
  })

  it('a 拓印 special puts its skill into a slot of the hero; dropping it takes the skill off', async () => {
    const page = await mount({ gameSeason: 'PK3' })
    page.byId('gunryaku-opt-20224')!.click()
    expect(page.events.gunryaku).toEqual([[20224]])
    expect(page.events.drop).toEqual([[2, tuo().name]])
    app!.unmount()
    const held = await mount({ gameSeason: 'PK3', gunryaku: [20224], skill1: tuo() })
    held.byId('gunryaku-opt-20224')!.click()
    expect(held.events.gunryaku).toEqual([[]])
    expect(held.events.skill1).toEqual([null])
  })

  it('keeps three normals at most', async () => {
    const page = await mount({ gameSeason: 'PK3', gunryaku: [24515, 24516, 24517] })
    expect(page.byId('gunryaku-opt-24520')?.hasAttribute('disabled')).toBe(true)
    expect(page.byId('gunryaku-opt-24518')?.hasAttribute('disabled')).toBe(false)
  })
})
