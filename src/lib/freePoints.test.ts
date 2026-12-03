// Free points: the budget per breakthrough star, and what a star drop takes back off an over-budget spread.
import { describe, expect, it } from 'vitest'
import { bonusCap, freePointsTotal, pointsLeft, trimBonus, trimStatsToStars, withBonus, type StatMap } from './freePoints'

const ZERO: StatMap = { lea: 0, val: 0, int: 0, pol: 0, cha: 0, spd: 0 }
const HIDEYOSHI = { cfg_id: 10006 }

describe('freePointsTotal', () => {
  it('is 50 plus 10 per star', () => {
    expect([0, 1, 2, 5].map((stars) => freePointsTotal(null, stars))).toEqual([50, 60, 70, 100])
  })

  it('gives 豐臣秀吉 15 more from one star up', () => {
    expect([0, 1, 5].map((stars) => freePointsTotal(HIDEYOSHI, stars))).toEqual([50, 75, 115])
  })
})

describe('spending free points', () => {
  it('counts what is left; a negative bonus spends nothing and an overspent spread is below 0', () => {
    expect(pointsLeft(ZERO, 80)).toBe(80)
    expect(pointsLeft({ ...ZERO, val: 40, spd: 15 }, 80)).toBe(25)
    expect(pointsLeft({ ...ZERO, val: 40, pol: -20 }, 80)).toBe(40)
    expect(pointsLeft({ ...ZERO, val: 100, int: 20 }, 70)).toBe(-50)
  })

  it('lets a stat hold its own points plus what is left', () => {
    expect(bonusCap(40, 25)).toBe(65)
    expect(bonusCap(0, 0)).toBe(0)
    expect(bonusCap(-20, 30)).toBe(30)
    expect(bonusCap(100, -50)).toBe(100)
    expect(bonusCap(0, -50)).toBe(0)
  })

  it('sets a stat to what is wanted, as far as the budget goes', () => {
    const some = { ...ZERO, val: 40, spd: 15 }
    expect(withBonus(some, 'int', 10, 80)).toEqual({ ...some, int: 10 })
    expect(withBonus(some, 'int', 60, 80)).toEqual({ ...some, int: 25 })
    expect(withBonus(some, 'val', 80, 80)).toEqual({ ...some, val: 65 })
    expect(withBonus(some, 'val', 12, 80)).toEqual({ ...some, val: 12 })
    expect(withBonus(some, 'val', -7, 80)).toEqual({ ...some, val: 0 })
    expect(withBonus(some, 'val', 12.6, 80)).toEqual({ ...some, val: 13 })
  })

  it('returns the same spread when the stat cannot move', () => {
    const full = { ...ZERO, val: 60, spd: 20 }
    expect(withBonus(full, 'int', 5, 80)).toBe(full)
    expect(withBonus(full, 'val', 60, 80)).toBe(full)
    expect(withBonus(full, 'val', 99, 80)).toBe(full)
  })

  it('only lets an overspent spread come down, and lifts a negative bonus to 0 at the least', () => {
    const over = { ...ZERO, val: 100, int: 20 }
    expect(withBonus(over, 'val', 120, 70)).toBe(over)
    expect(withBonus(over, 'lea', 10, 70)).toBe(over)
    expect(withBonus(over, 'val', 40, 70)).toEqual({ ...ZERO, val: 40, int: 20 })
    const low = { ...ZERO, pol: -20, val: 30 }
    expect(withBonus(low, 'pol', -19, 80)).toEqual({ ...ZERO, pol: 0, val: 30 })
    expect(withBonus(low, 'pol', 99, 80)).toEqual({ ...ZERO, pol: 50, val: 30 })
  })
})

describe('trimBonus', () => {
  it('takes only the overflow, off the largest bonus', () => {
    expect(trimBonus({ ...ZERO, val: 100 }, 70)).toEqual({ ...ZERO, val: 70 })
    expect(trimBonus({ ...ZERO, val: 60, int: 50 }, 70)).toEqual({ ...ZERO, val: 20, int: 50 })
    expect(trimBonus({ ...ZERO, lea: 10, spd: 65 }, 50)).toEqual({ ...ZERO, lea: 10, spd: 40 })
  })

  it('goes on to the next largest once the largest is at 0', () => {
    expect(trimBonus({ ...ZERO, val: 40, int: 35, spd: 25 }, 50)).toEqual({ ...ZERO, val: 0, int: 25, spd: 25 })
    expect(trimBonus({ lea: 10, val: 30, int: 20, pol: 5, cha: 15, spd: 20 }, 0)).toEqual(ZERO)
  })

  it('breaks a tie in stat order: lea, val, int, pol, cha, spd', () => {
    expect(trimBonus({ ...ZERO, int: 50, val: 50 }, 70)).toEqual({ ...ZERO, val: 20, int: 50 })
    expect(trimBonus({ ...ZERO, spd: 30, cha: 30, lea: 30 }, 50)).toEqual({ ...ZERO, lea: 0, cha: 20, spd: 30 })
  })

  it('leaves negative bonuses alone and does not count them as spare points', () => {
    expect(trimBonus({ ...ZERO, val: 80, pol: -20 }, 70)).toEqual({ ...ZERO, val: 70, pol: -20 })
    expect(trimBonus({ ...ZERO, val: 60, pol: -20 }, 70)).toEqual({ ...ZERO, val: 60, pol: -20 })
  })

  it('returns the same spread when nothing overflows', () => {
    const exact = { ...ZERO, val: 40, int: 30 }
    expect(trimBonus(exact, 70)).toBe(exact)
    expect(trimBonus(ZERO, 50)).toBe(ZERO)
  })

  it('takes 25 off 豐臣秀吉 going from one star to none', () => {
    const spent = { ...ZERO, int: 75 }
    expect(trimBonus(spent, freePointsTotal(HIDEYOSHI, 1))).toBe(spent)
    expect(trimBonus(spent, freePointsTotal(HIDEYOSHI, 0))).toEqual({ ...ZERO, int: 50 })
  })
})

describe('trimStatsToStars', () => {
  const base: StatMap = { lea: 190, val: 186.5, int: 187, pol: 200.5, cha: 171, spd: 118 }
  const hero = { cfg_id: 1, stats: base }

  it('takes the overflow off the stored stat and keeps the others as stored', () => {
    expect(trimStatsToStars(hero, { ...base, val: 286.5 }, 2)).toEqual({ ...base, val: 256.5 })
    expect(trimStatsToStars(hero, { ...base, val: 246.5, int: 227, pol: 190.5 }, 2)).toEqual({ ...base, val: 216.5, int: 227, pol: 190.5 })
  })

  it('returns the same stats when the spread fits the new star count', () => {
    const stats = { ...base, val: 236.5, spd: 138 }
    expect(trimStatsToStars(hero, stats, 2)).toBe(stats)
  })

  it('counts the hero\'s own extra points', () => {
    const hideyoshi = { cfg_id: 10006, stats: base }
    const stats = { ...base, int: 262 }
    expect(trimStatsToStars(hideyoshi, stats, 1)).toBe(stats)
    expect(trimStatsToStars(hideyoshi, stats, 0)).toEqual({ ...base, int: 237 })
  })

  it('trims a stored set that lacks a stat without inventing it', () => {
    const partial = { lea: 190, val: 286.5, int: 187 } as StatMap
    expect(trimStatsToStars(hero, partial, 2)).toEqual({ lea: 190, val: 256.5, int: 187 })
  })

  it('leaves the stats of a hero with no base stats', () => {
    const stats = { lea: 300, val: 300, int: 300, pol: 300, cha: 300, spd: 300 }
    expect(trimStatsToStars({ cfg_id: 1 }, stats, 0)).toBe(stats)
    expect(trimStatsToStars(null, stats, 0)).toBe(stats)
  })
})
