// The site lists only playable rows: an NPC-only hero or skill (npc: true, 開荒 garrison) stays in .build/*.json for the
// engine and never reaches the pickers.
import { describe, expect, it } from 'vitest'
import heroesData from '../../.build/heroes.json'
import skillsData from '../../.build/skills.json'
import { useData } from './useData'

describe('useData', () => {
  it('drops the NPC-only rows of the build and keeps every other row', () => {
    const { heroes, skills } = useData()
    const npcHeroes = (heroesData as { name: string; npc?: boolean }[]).filter((h) => h.npc).map((h) => h.name)
    const npcSkills = (skillsData as { name: string; npc?: boolean }[]).filter((s) => s.npc).map((s) => s.name)
    expect(npcHeroes).toContain('穴山信君')
    expect(npcSkills).toEqual(expect.arrayContaining(['五龍城忠弓', '犬山離弦', '梅雪縱橫']))
    for (const name of npcHeroes) expect(heroes.value.map((h) => h.name)).not.toContain(name)
    for (const name of npcSkills) expect(skills.value.map((s) => s.name)).not.toContain(name)
    expect(heroes.value).toHaveLength(heroesData.length - npcHeroes.length)
  })
})
