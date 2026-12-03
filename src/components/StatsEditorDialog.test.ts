// The free-point dialog: a budget header and, per stat, MIN ( − ( slider ) + ) MAX. Everything is a draft until
// 確認修改. Element Plus is stubbed; results are read from the slider's ARIA values and from what gets saved.
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp, defineComponent, h, nextTick, ref, type App, type Component } from 'vue'
import { useData, type Hero } from '../composables/useData'
import StatsEditorDialog from './StatsEditorDialog.vue'

const Passthrough = defineComponent({ setup: (_, { slots }) => () => h('div', Object.values(slots).map((slot) => slot?.())) })
const ElButton = defineComponent({ setup: (_, { slots }) => () => h('button', slots.default?.()) })
const STUBS: Record<string, Component> = { ElDialog: Passthrough, ElButton }
const KEYS = ['lea', 'val', 'int', 'pol', 'cha', 'spd'] as const
type Key = typeof KEYS[number]
const ZERO = { lea: 0, val: 0, int: 0, pol: 0, cha: 0, spd: 0 }

let app: App | null = null
afterEach(() => {
  app?.unmount()
  app = null
  vi.useRealTimers()
})

const { heroes } = useData()
const nobunaga = (): Hero => heroes.value.find((h) => h.name_jp === '織田信長')!

// Opened after mounting, as the slot does: the dialog reads the stats when it opens. 5 stars: 100 points.
const open = async (bonus: Partial<Record<Key, number>>, breakthrough = 5) => {
  const hero = nobunaga()
  const base = hero.stats!
  const stats = { ...base }
  for (const k of KEYS) stats[k] += bonus[k] ?? 0
  const saved: Record<string, number>[] = []
  const visible = ref(false)
  const root = document.createElement('div')
  app = createApp(defineComponent({
    setup: () => () => h(StatsEditorDialog, {
      modelValue: visible.value, hero, stats, breakthrough,
      'onUpdate:stats': (s: Record<string, number>) => saved.push(s),
    }),
  }))
  for (const [name, stub] of Object.entries(STUBS)) app.component(name, stub)
  app.mount(root)
  visible.value = true
  await nextTick()
  const el = <T extends HTMLElement = HTMLButtonElement>(id: string) => root.querySelector<T>(`[data-testid="${id}"]`)!
  const press = async (id: string) => {
    el(id).click()
    await nextTick()
  }
  const slider = (key: Key) => el<HTMLElement>(`stats-${key}-slider`)
  const now = (key: Key) => Number(slider(key).getAttribute('aria-valuenow'))
  const reach = (key: Key) => Number(slider(key).getAttribute('aria-valuemax'))
  const type = async (key: Key, ...names: string[]) => {
    for (const name of names) slider(key).dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }))
    await nextTick()
  }
  // The track of every stat is laid out from x = 100 to x = 300.
  const pointer = async (id: string, kind: string, clientX = 0, init: PointerEventInit = {}) => {
    const target = el<HTMLElement>(id)
    target.getBoundingClientRect = () => ({ left: 100, width: 200, right: 300, top: 0, bottom: 28, height: 28, x: 100, y: 0 }) as DOMRect
    target.dispatchEvent(new PointerEvent(kind, { clientX, pointerId: 1, button: 0, bubbles: true, ...init }))
    await nextTick()
  }
  const save = async () => {
    el('stats-save').click()
    await nextTick()
    return Object.fromEntries(KEYS.map((k) => [k, saved[saved.length - 1][k] - base[k]]))
  }
  return { root, el, press, slider, now, reach, type, pointer, save, saved }
}

describe('the free-point dialog', () => {
  it('gives each of the six stats MIN, −, a slider, + and MAX, and no ±10 keys', async () => {
    const page = await open({})
    for (const k of KEYS) {
      expect(page.el(`stats-${k}-min`).textContent).toBe('MIN')
      expect(page.el(`stats-${k}-minus`).textContent).toBe('−')
      expect(page.slider(k).getAttribute('role')).toBe('slider')
      expect(page.el(`stats-${k}-plus`).textContent).toBe('+')
      expect(page.el(`stats-${k}-max`).textContent).toBe('MAX')
    }
    expect(Array.from(page.root.querySelectorAll('button')).filter((b) => b.textContent?.includes('10'))).toEqual([])
  })

  it('MAX puts every point still left on that stat', async () => {
    const page = await open({ val: 30 })
    await page.press('stats-int-max')
    expect(page.slider('int').textContent).toBe('+70')
    expect(await page.save()).toEqual({ ...ZERO, val: 30, int: 70 })
  })

  it('MAX adds to what the stat already has', async () => {
    const page = await open({ val: 30, spd: 20 }, 2)
    await page.press('stats-val-max')
    expect(await page.save()).toEqual({ ...ZERO, val: 50, spd: 20 })
  })

  it('MIN takes all of that stat\'s points back, and they can be spent elsewhere', async () => {
    const page = await open({ val: 60, int: 40 })
    await page.press('stats-val-min')
    expect(page.slider('val').textContent).toBe('0')
    await page.press('stats-spd-max')
    expect(await page.save()).toEqual({ ...ZERO, int: 40, spd: 60 })
  })

  it('− and + move one point', async () => {
    const page = await open({ val: 30 })
    await page.press('stats-val-plus')
    await page.press('stats-val-plus')
    await page.press('stats-int-plus')
    await page.press('stats-val-minus')
    expect(await page.save()).toEqual({ ...ZERO, val: 31, int: 1 })
  })

  it('shows the result of each stat next to its capsule', async () => {
    const page = await open({ val: 30 })
    const base = nobunaga().stats!
    expect(page.el('stats-val-result').textContent).toBe(String(base.val + 30))
    await page.press('stats-val-max')
    expect(page.el('stats-val-result').textContent).toBe(String(base.val + 100))
    expect(page.el('stats-lea-result').textContent).toBe(String(base.lea))
  })

  it('changes nothing until 確認修改', async () => {
    const page = await open({ val: 60 })
    await page.press('stats-val-min')
    expect(page.saved).toEqual([])
  })

  it('turns MIN and − off on a stat with no points, MAX and + off when none are left', async () => {
    const page = await open({ val: 100 })
    const off = (part: string) => KEYS.filter((k) => page.el(`stats-${k}-${part}`).disabled)
    expect(off('min')).toEqual(['lea', 'int', 'pol', 'cha', 'spd'])
    expect(off('minus')).toEqual(['lea', 'int', 'pol', 'cha', 'spd'])
    expect(off('max')).toEqual([...KEYS])
    expect(off('plus')).toEqual([...KEYS])
    await page.press('stats-val-min')
    expect(off('min')).toEqual([...KEYS])
    expect(off('max')).toEqual([])
    expect(off('plus')).toEqual([])
  })

  it('lets MIN bring an over-budget spread back under, with MAX off while it is over', async () => {
    const page = await open({ val: 100, int: 20 }, 2)
    expect(page.el('stats-lea-max').disabled).toBe(true)
    await page.press('stats-val-min')
    await page.press('stats-lea-max')
    expect(await page.save()).toEqual({ ...ZERO, lea: 50, int: 20 })
  })
})

describe('the slider of a stat', () => {
  it('says what it holds and how far it can go: its own points plus what is left', async () => {
    const page = await open({ val: 30, spd: 20 })
    const aria = (key: Key, name: string) => page.slider(key).getAttribute(`aria-${name}`)
    expect(['valuemin', 'valuenow', 'valuemax', 'label'].map((name) => aria('val', name))).toEqual(['0', '30', '80', '武勇加點'])
    expect(['valuemin', 'valuenow', 'valuemax', 'label'].map((name) => aria('lea', name))).toEqual(['0', '0', '50', '統率加點'])
    expect(page.slider('val').tabIndex).toBe(0)
  })

  it('steps 1 with the arrows and 10 with PageUp / PageDown; Home is 0 and End the most it can hold', async () => {
    const page = await open({ spd: 20 })
    await page.type('val', 'ArrowRight', 'ArrowUp', 'ArrowRight')
    expect(page.now('val')).toBe(3)
    await page.type('val', 'ArrowLeft')
    await page.type('val', 'ArrowDown')
    expect(page.now('val')).toBe(1)
    await page.type('val', 'PageUp', 'PageUp')
    expect(page.now('val')).toBe(21)
    await page.type('val', 'PageDown')
    expect(page.now('val')).toBe(11)
    await page.type('val', 'End')
    expect(page.now('val')).toBe(80)
    await page.type('val', 'Home')
    expect(page.now('val')).toBe(0)
    await page.type('val', 'Tab', 'a')
    expect(page.now('val')).toBe(0)
  })

  it('stops at the points still left and at 0', async () => {
    const page = await open({ val: 30, spd: 65 })
    await page.type('val', 'PageUp')
    expect(page.now('val')).toBe(35)
    await page.type('val', 'ArrowRight')
    await page.type('val', 'End')
    expect(page.now('val')).toBe(35)
    await page.type('int', 'ArrowRight')
    expect(page.now('int')).toBe(0)
    await page.type('val', 'PageDown', 'PageDown', 'PageDown')
    await page.type('val', 'PageDown')
    expect(page.now('val')).toBe(0)
    expect(await page.save()).toEqual({ ...ZERO, spd: 65 })
  })

  it('takes the point under a press on its track, on the scale of all free points', async () => {
    const page = await open({})
    await page.pointer('stats-val-track', 'pointerdown', 200)
    expect(page.now('val')).toBe(50)
    await page.pointer('stats-val-track', 'pointerup', 200)
    await page.pointer('stats-val-track', 'pointerdown', 137)
    expect(page.now('val')).toBe(19)
    app!.unmount()
    const fewer = await open({}, 2)
    await fewer.pointer('stats-val-track', 'pointerdown', 200)
    expect(fewer.now('val')).toBe(35)
  })

  it('goes no further than its own points plus what is left, and no lower than 0', async () => {
    const page = await open({ val: 10, spd: 60 })
    await page.pointer('stats-val-track', 'pointerdown', 300)
    expect(page.now('val')).toBe(40)
    await page.pointer('stats-val-track', 'pointermove', 900)
    expect(page.now('val')).toBe(40)
    await page.pointer('stats-val-track', 'pointermove', -50)
    expect(page.now('val')).toBe(0)
    expect(page.reach('val')).toBe(40)
  })

  it('follows a drag until the pointer is released', async () => {
    const page = await open({})
    await page.pointer('stats-int-track', 'pointermove', 250)
    expect(page.now('int')).toBe(0)
    await page.pointer('stats-int-track', 'pointerdown', 150)
    expect(page.now('int')).toBe(25)
    await page.pointer('stats-int-track', 'pointermove', 250)
    expect(page.now('int')).toBe(75)
    await page.pointer('stats-int-track', 'pointerup', 250)
    await page.pointer('stats-int-track', 'pointermove', 120)
    expect(page.now('int')).toBe(75)
    await page.pointer('stats-int-track', 'pointerdown', 160)
    await page.pointer('stats-int-track', 'pointercancel', 160)
    await page.pointer('stats-int-track', 'pointermove', 300)
    expect(await page.save()).toEqual({ ...ZERO, int: 30 })
  })

  it('ignores a press that is not the main button', async () => {
    const page = await open({})
    await page.pointer('stats-val-track', 'pointerdown', 200, { button: 2 })
    await page.pointer('stats-val-plus', 'pointerdown', 0, { button: 2 })
    expect(page.now('val')).toBe(0)
  })
})

describe('holding − or +', () => {
  it('steps once at the press, again after 350 ms, then faster and faster until the release', async () => {
    vi.useFakeTimers()
    const page = await open({})
    await page.pointer('stats-val-plus', 'pointerdown')
    expect(page.now('val')).toBe(1)
    await vi.advanceTimersByTimeAsync(349)
    expect(page.now('val')).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(page.now('val')).toBe(2)
    await vi.advanceTimersByTimeAsync(280)
    expect(page.now('val')).toBe(3)
    await vi.advanceTimersByTimeAsync(224)
    expect(page.now('val')).toBe(4)
    await page.pointer('stats-val-plus', 'pointerup')
    await vi.advanceTimersByTimeAsync(5000)
    expect(page.now('val')).toBe(4)
  })

  it('ends up repeating every 40 ms', async () => {
    vi.useFakeTimers()
    const page = await open({})
    await page.pointer('stats-val-plus', 'pointerdown')
    await vi.advanceTimersByTimeAsync(2000)
    const before = page.now('val')
    await vi.advanceTimersByTimeAsync(400)
    expect(page.now('val') - before).toBe(10)
  })

  it('works downwards on −', async () => {
    vi.useFakeTimers()
    const page = await open({ val: 30 })
    await page.pointer('stats-val-minus', 'pointerdown')
    await vi.advanceTimersByTimeAsync(350 + 280)
    await page.pointer('stats-val-minus', 'pointerup')
    expect(page.now('val')).toBe(27)
  })

  it('stops when the pointer leaves the key or the press is cancelled', async () => {
    vi.useFakeTimers()
    const page = await open({})
    await page.pointer('stats-val-plus', 'pointerdown')
    await page.pointer('stats-val-plus', 'pointerleave')
    await vi.advanceTimersByTimeAsync(5000)
    expect(page.now('val')).toBe(1)
    await page.pointer('stats-val-plus', 'pointerdown')
    await page.pointer('stats-val-plus', 'pointercancel')
    await vi.advanceTimersByTimeAsync(5000)
    expect(page.now('val')).toBe(2)
  })

  it('stops at the last point and does not start again when points come free', async () => {
    vi.useFakeTimers()
    const page = await open({ val: 97 })
    await page.pointer('stats-int-plus', 'pointerdown')
    await vi.advanceTimersByTimeAsync(5000)
    expect(page.now('int')).toBe(3)
    await page.press('stats-val-min')
    await vi.advanceTimersByTimeAsync(5000)
    expect(page.now('int')).toBe(3)
  })

  it('stops when the dialog goes away', async () => {
    vi.useFakeTimers()
    const page = await open({})
    await page.pointer('stats-val-plus', 'pointerdown')
    expect(vi.getTimerCount()).toBe(1)
    app!.unmount()
    app = null
    expect(vi.getTimerCount()).toBe(0)
  })

  it('does nothing on a key that is off, even where the browser still reports the press', async () => {
    vi.useFakeTimers()
    const page = await open({ pol: -20, val: 100 })
    await page.pointer('stats-pol-minus', 'pointerdown')
    await page.pointer('stats-pol-plus', 'pointerdown')
    await vi.advanceTimersByTimeAsync(2000)
    expect(page.slider('pol').textContent).toBe('-20')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('counts a mouse press once: the click that follows it adds nothing', async () => {
    const page = await open({})
    await page.pointer('stats-val-plus', 'pointerdown')
    await page.pointer('stats-val-plus', 'pointerup')
    page.el('stats-val-plus').dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }))
    await nextTick()
    expect(page.now('val')).toBe(1)
  })
})

describe('the budget header', () => {
  const header = (page: Awaited<ReturnType<typeof open>>) => ({
    label: page.el('stats-budget-label').textContent,
    left: page.el('stats-left').textContent,
    state: page.el('stats-budget').dataset.state,
    bar: page.el('stats-budget-bar').style.width,
  })

  it('shows the points left, out of the total, and the used share as a bar', async () => {
    const page = await open({ val: 30 })
    expect(header(page)).toEqual({ label: '剩餘可分配加點', left: '70', state: 'open', bar: '30%' })
    expect(page.el('stats-budget').textContent).toContain('/ 100')
    await page.type('int', 'PageUp')
    expect(header(page)).toEqual({ label: '剩餘可分配加點', left: '60', state: 'open', bar: '40%' })
  })

  it('reads 已全部分配 once nothing is left', async () => {
    const page = await open({ val: 30 })
    await page.press('stats-int-max')
    expect(header(page)).toEqual({ label: '已全部分配', left: '0', state: 'done', bar: '100%' })
  })

  it('keeps a spread saved over budget as it is, marked as over', async () => {
    const page = await open({ val: 100, int: 20 }, 2)
    expect(header(page)).toEqual({ label: '剩餘可分配加點', left: '-50', state: 'over', bar: '100%' })
    expect(page.now('val')).toBe(100)
    expect(page.reach('val')).toBe(100)
    expect(page.reach('lea')).toBe(0)
  })
})

describe('重置 and 確認修改', () => {
  it('重置 is off while every bonus is 0, and puts every stat back to 0', async () => {
    const page = await open({})
    expect(page.el('stats-reset').disabled).toBe(true)
    await page.type('val', 'PageUp')
    await page.type('spd', 'ArrowRight')
    expect(page.el('stats-reset').disabled).toBe(false)
    await page.press('stats-reset')
    expect(KEYS.map((k) => page.now(k))).toEqual([0, 0, 0, 0, 0, 0])
    expect(page.el('stats-reset').disabled).toBe(true)
  })

  it('重置 gives a saved spread back as a draft that can be confirmed', async () => {
    const page = await open({ val: 60, int: 40 })
    expect(page.el('stats-reset').disabled).toBe(false)
    await page.press('stats-reset')
    expect(await page.save()).toEqual(ZERO)
  })

  it('確認修改 is off until the draft differs from what the dialog opened with', async () => {
    const page = await open({ val: 60 })
    expect(page.el('stats-save').disabled).toBe(true)
    await page.type('val', 'ArrowRight')
    expect(page.el('stats-save').disabled).toBe(false)
    await page.type('val', 'ArrowLeft')
    expect(page.el('stats-save').disabled).toBe(true)
    await page.press('stats-save')
    expect(page.saved).toEqual([])
  })
})
