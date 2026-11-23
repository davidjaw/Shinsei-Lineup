<template>
  <div data-testid="gunryaku">
    <button
      type="button"
      class="w-full flex items-center gap-1 md:gap-1.5 rounded border px-1 md:px-2 py-0.5 md:py-1 text-left text-[9px] md:text-xs transition-all"
      :class="off
        ? 'border-red-300 bg-red-50 hover:border-red-500'
        : picked.length
          ? 'border-amber-300 bg-amber-50 hover:border-amber-500'
          : 'border-dashed border-gray-300 bg-white hover:border-amber-400 hover:bg-amber-50'"
      :title="off ? `${off} 沒有時勢武英：留在原位，可以用「移除非本賽季」清掉` : '選擇時勢武英強化'"
      data-testid="gunryaku-open"
      @click="open = true"
    >
      <span class="flex-shrink-0 font-bold text-amber-700" :class="{ 'opacity-60': off }">時勢武英</span>
      <span v-if="picked.length" class="flex-1 min-w-0 truncate text-ink" data-testid="gunryaku-picked">
        <template v-for="(c, i) in picked" :key="c.id">
          <span v-if="i" class="text-ink-mute">・</span>
          <span :class="c.kind === 'special' ? 'font-bold text-amber-800' : ''">{{ c.name }}</span>
        </template>
      </span>
      <span v-else class="flex-1 text-ink-mute">未強化</span>
      <span v-if="cost" class="flex-shrink-0 font-bold text-amber-700">COST +{{ cost }}</span>
      <span v-if="off" class="flex-shrink-0 rounded-sm bg-red-600 px-1 text-[8px] md:text-[10px] font-bold text-white" data-testid="gunryaku-off">非 {{ off }}</span>
    </button>

    <el-dialog v-model="open" :title="`時勢武英 — ${hero.name}`" width="min(560px, 94vw)" append-to-body align-center>
      <p class="mb-3 text-xs text-gray-500" data-testid="gunryaku-provisional">含推估值：數值依截圖整理，PK3 戰報出來前都是暫定</p>
      <section v-for="group in groups" :key="group.kind" class="mb-4 last:mb-0">
        <h3 class="mb-2 flex items-baseline gap-2 text-sm font-bold text-gray-800">
          {{ group.label }}
          <small class="font-normal text-gray-400">{{ group.count }}／{{ group.max }}</small>
        </h3>
        <div class="grid gap-2 sm:grid-cols-2">
          <button
            v-for="c in group.choices"
            :key="c.id"
            type="button"
            class="rounded border px-2.5 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-45"
            :class="picks.includes(c.id) ? 'border-amber-500 bg-amber-50 ring-1 ring-amber-400' : 'border-gray-200 hover:border-amber-400 hover:bg-amber-50/60'"
            :disabled="full(c)"
            :aria-pressed="picks.includes(c.id)"
            :data-testid="`gunryaku-opt-${c.id}`"
            @click="toggle(c)"
          >
            <b class="block text-sm text-gray-800">
              {{ c.name }}<small v-if="c.cost" class="ml-2 font-normal text-amber-700">COST +{{ c.cost }}</small>
            </b>
            <span class="block text-xs text-gray-500">{{ c.skill ? TUO_NOTE : c.text }}</span>
          </button>
        </div>
      </section>
      <p v-if="cost" class="mt-3 text-xs text-amber-700">COST +{{ cost }}</p>
      <template #footer>
        <el-button :disabled="!picks.length" data-testid="gunryaku-clear" @click="emit('update', [])">全部取消</el-button>
        <el-button type="primary" data-testid="gunryaku-done" @click="open = false">完成</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
// A role's PK3 時勢武英: a line under the traits with what is picked (or 未強化), and the dialog that picks it: the
// special options, one at most (a 拓印 skill among them: picking it puts the skill into a slot of this hero), and the
// normal ones up to the table's bound. Rules and table: ../lib/gunryaku.ts. `off`: the page's 劇本 has no 時勢武英,
// so what is picked is marked as the season marks (kept, not removed).
import { computed, ref } from 'vue'
import type { Hero } from '../composables/useData'
import { GUNRYAKU, gunryakuChoices, gunryakuCost, toggleGunryaku, type GunryakuChoice } from '../lib/gunryaku'

const props = defineProps<{ hero: Hero; picks: readonly number[]; off?: string | null }>()
const emit = defineEmits<{ update: [picks: number[]] }>()

const TUO_NOTE = '拓印戰法：放進這位武將的戰法格，與原戰法同隊視為同一個戰法'

const open = ref(false)
const choices = computed(() => gunryakuChoices(props.hero.name_jp))
const picked = computed(() => choices.value.filter((c) => props.picks.includes(c.id)))
const cost = computed(() => gunryakuCost(props.picks))
const countOf = (kind: GunryakuChoice['kind']): number => picked.value.filter((c) => c.kind === kind).length
const groups = computed(() => [
  { kind: 'special', label: '特異強化', max: GUNRYAKU.pick.special, count: countOf('special'), choices: choices.value.filter((c) => c.kind === 'special') },
  { kind: 'normal', label: '普通強化', max: GUNRYAKU.pick.normal, count: countOf('normal'), choices: choices.value.filter((c) => c.kind === 'normal') },
])
/** A normal option past the bound waits until one is dropped; a special replaces the other. */
const full = (c: GunryakuChoice): boolean =>
  c.kind === 'normal' && !props.picks.includes(c.id) && countOf('normal') >= GUNRYAKU.pick.normal

const toggle = (c: GunryakuChoice): void =>
  emit('update', toggleGunryaku(props.hero.name_jp || props.hero.name, props.picks, c.id))
</script>
