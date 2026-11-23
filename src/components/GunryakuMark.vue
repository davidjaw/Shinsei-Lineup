<template>
  <span class="flex-shrink-0 rounded-sm bg-amber-100 px-0.5 md:px-1 text-[8px] md:text-[10px] font-bold leading-[1.3] text-amber-800" :title="title" :aria-label="title" :data-testid="testid">武英</span>
</template>

<script setup lang="ts">
// The small seal on a skill row whose skill the hero's PK3 時勢武英 picks change; its title names the picks.
import { computed } from 'vue'
import type { SkillChange } from '../lib/gunryaku'

const props = defineProps<{ changes: readonly SkillChange[]; testid?: string }>()
const title = computed(() => `時勢武英改變了這個戰法：${props.changes.map((c) => c.name).join('、')}`)
</script>
