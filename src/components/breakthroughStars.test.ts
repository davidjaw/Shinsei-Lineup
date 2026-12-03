// A slot's breakthrough stars: a drop takes the free points that no longer fit off the stats, in the same step as the
// new star count; a raise, and the rarity clamp on a loaded slot, change no stat. Element Plus is stubbed.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, type App, type Component } from 'vue'
import { useData, type Hero } from '../composables/useData'
import LineupSlot from './LineupSlot.vue'

const Passthrough = defineComponent({ setup: (_, { slots }) => () => h('div', Object.values(slots).map((slot) => slot?.())) })
const ElButton = defineComponent({ setup: (_, { slots }) => () => h('button', slots.default?.()) })
const STUBS: Record<string, Component> = { ElIcon: Passthrough, ElPopover: Passthrough, ElTooltip: Passthrough, ElSwitch: Passthrough, ElDialog: Passthrough, ElButton }

let app: App | null = null
afterEach(() => {
  app?.unmount()
  app = null
  vi.restoreAllMocks()
})

const { heroes } = useData()
const heroNamed = (nameJp: string): Hero => heroes.value.find((h) => h.name_jp === nameJp)!
const spread = (hero: Hero, bonus: Partial<Record<keyof NonNullable<Hero['stats']>, number>>) => {
  const stats = { ...hero.stats! }
  for (const [k, v] of Object.entries(bonus)) stats[k as keyof typeof stats] += v
  return stats
}

const mount = async (hero: Hero, breakthrough: number, stats: object) => {
  const root = document.createElement('div')
  const events: { stars: number[]; stats: object[] } = { stars: [], stats: [] }
  app = createApp(LineupSlot, {
    title: '大將', role: 'main', hero, stats, breakthrough, gameSeasonMark: null,
    'onUpdate:breakthrough': (v: number) => events.stars.push(v),
    'onUpdate:stats': (v: object) => events.stats.push(v),
  })
  for (const [name, stub] of Object.entries(STUBS)) app.component(name, stub)
  app.mount(root)
  await nextTick()
  const click = (id: string) => root.querySelector<HTMLElement>(`[data-testid="${id}"]`)!.click()
  return { events, click }
}

describe('dropping the breakthrough stars', () => {
  const nobunaga = () => heroNamed('織田信長')

  it('takes the overflow off the stat with the most free points', async () => {
    const hero = nobunaga()
    const page = await mount(hero, 5, spread(hero, { val: 100 }))
    page.click('star-2')
    expect(page.events).toEqual({ stars: [2], stats: [spread(hero, { val: 70 })] })
  })

  it('does the same from the mobile star popover', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList)
    const hero = nobunaga()
    const page = await mount(hero, 5, spread(hero, { val: 60, int: 40 }))
    page.click('mobile-star-3')
    expect(page.events).toEqual({ stars: [3], stats: [spread(hero, { val: 40, int: 40 })] })
  })

  it('trims to the 50 base points when the current star is clicked again', async () => {
    const hero = nobunaga()
    const page = await mount(hero, 3, spread(hero, { lea: 40, spd: 40 }))
    page.click('star-3')
    expect(page.events).toEqual({ stars: [0], stats: [spread(hero, { lea: 10, spd: 40 })] })
  })

  it('keeps the stats when the spread still fits', async () => {
    const hero = nobunaga()
    const page = await mount(hero, 5, spread(hero, { val: 50, int: 20 }))
    page.click('star-2')
    expect(page.events).toEqual({ stars: [2], stats: [] })
  })

  it('takes 豐臣秀吉\'s 15 extra points with the last star', async () => {
    const hero = heroNamed('豊臣秀吉')
    const page = await mount(hero, 1, spread(hero, { int: 75 }))
    page.click('star-1')
    expect(page.events).toEqual({ stars: [0], stats: [spread(hero, { int: 50 })] })
  })
})

describe('what leaves an over-budget spread alone', () => {
  it('raising the stars', async () => {
    const hero = heroNamed('織田信長')
    const page = await mount(hero, 2, spread(hero, { val: 100 }))
    page.click('star-3')
    expect(page.events).toEqual({ stars: [3], stats: [] })
  })

  it('the rarity clamp on a slot loaded with more stars than the hero can have', async () => {
    const hero = heroes.value.find((h) => Number(h.rarity) === 4)!
    const page = await mount(hero, 5, spread(hero, { val: 100 }))
    expect(page.events).toEqual({ stars: [4], stats: [] })
  })
})
