<template>
  <div class="text-xs space-y-2" data-testid="skill-detail">
    <div class="flex justify-between items-start">
      <div class="font-bold text-focus flex flex-col">
        <span>{{ skill.type }}</span>
        <span v-if="rate" class="text-[10px] text-gray-500 mt-0.5">
          發動機率 {{ rate }}<template v-if="raised"> → <b class="font-bold text-amber-700" data-testid="skill-rate-raised">{{ raised }}</b></template>
        </span>
      </div>
      <div class="flex items-center gap-1 scale-90 origin-top-right">
        <span class="text-[10px] text-gray-400">滿級</span>
        <el-switch :model-value="maxLevel" size="small" @update:model-value="(v: string | number | boolean) => emit('update:maxLevel', !!v)" />
      </div>
    </div>
    <SkillDescription
      :description="skill.description"
      :commander-description="skill.commander_description"
      :is-max-level="maxLevel"
      :vars="skill.vars"
    />
    <div v-if="changes?.changes.length" class="rounded border-l-2 border-amber-500 bg-amber-50 px-2 py-1.5" data-testid="skill-gunryaku">
      <p class="text-[11px] font-bold text-amber-800">時勢武英的改變</p>
      <ul class="mt-0.5 space-y-0.5 text-xs text-ink">
        <li v-for="c in changes.changes" :key="c.id"><b class="font-semibold">{{ c.name }}</b><span v-if="c.commander" class="text-ink-mute">（大將技）</span>：{{ c.text }}</li>
      </ul>
    </div>
    <div v-if="skill.target" class="text-xs text-gray-400 italic mt-2">目標: {{ skill.target }}</div>
    <div v-if="skill.tags?.length" class="flex flex-wrap gap-1 mt-2">
      <span v-for="tag in skill.tags" :key="tag" class="text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded border border-blue-100">{{ tag }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
// A skill's detail in a slot's popover: type, rate (level 1 or max, the 滿級 switch), text, target and tags.
// `changes`: what the hero's PK3 時勢武英 picks change on it (../lib/gunryaku.ts skillChanges): the max-level rate they
// raise, shown old → new, and each pick's line under the text.
import { computed } from 'vue'
import type { Skill } from '../composables/useData'
import { formatRate } from '../constants/gameData'
import { raisedRate, type SkillChange } from '../lib/gunryaku'
import SkillDescription from './SkillDescription.vue'

const props = defineProps<{ skill: Skill; maxLevel: boolean; changes?: { rate: number; changes: SkillChange[] } }>()
const emit = defineEmits<{ 'update:maxLevel': [value: boolean] }>()

const rate = computed(() => formatRate(props.skill.activation_rate, props.maxLevel))
/** The raised rate, at max level only (the picks add their points there); null when nothing changes. */
const raised = computed(() => {
  if (!props.maxLevel || !rate.value || !props.changes?.rate) return null
  const next = raisedRate(rate.value, props.changes.rate)
  return next === rate.value ? null : next
})
</script>
