<template>
  <el-dialog
    :model-value="modelValue"
    width="min(460px, calc(100vw - 12px))"
    class="stats-dialog"
    append-to-body
    align-center
    @update:model-value="(v: boolean) => emit('update:modelValue', v)"
  >
    <template #header="head">
      <div class="flex items-center gap-2">
        <span class="w-[3px] h-5 rounded-sm bg-gradient-to-b from-focus to-focus/55" />
        <span :id="head?.titleId" class="font-brand font-bold text-base leading-tight text-ink">自由屬性加點</span>
      </div>
    </template>
    <div class="tabular-nums">
      <div class="rounded-lg bg-highlight px-3 pt-[9px] pb-2.5 mb-2.5" :data-state="budgetState" data-testid="stats-budget">
        <div class="flex items-baseline justify-between text-[12.5px] text-ink-soft">
          <span data-testid="stats-budget-label">{{ left === 0 ? '已全部分配' : '剩餘可分配加點' }}</span>
          <span>
            <b class="text-xl font-bold" :class="BUDGET_INK[budgetState]" data-testid="stats-left">{{ left }}</b>
            <span class="text-slate-500"> / {{ total }}</span>
          </span>
        </div>
        <div class="h-1 mt-[7px] rounded-sm bg-amber-800/[.14] overflow-hidden">
          <i
            class="block h-full rounded-sm transition-[width] duration-150"
            :class="left === 0 ? 'bg-emerald-700' : 'bg-focus'"
            :style="{ width: usedShare }"
            data-testid="stats-budget-bar"
          />
        </div>
      </div>
      <StatPointRow
        v-for="key in STAT_KEYS"
        :key="key"
        :stat-key="key"
        :label="STAT_LABELS[key]"
        :name="STAT_NAMES[key]"
        :base="heroBaseStats[key]"
        :bonus="draft[key]"
        :left="left"
        :total="total"
        @set="(wanted) => setBonus(key, wanted)"
        @step="(delta) => setBonus(key, draft[key] + delta)"
      />
    </div>
    <template #footer>
      <div class="flex items-center">
        <button
          type="button"
          class="px-0.5 py-1 text-[13px] text-slate-500 enabled:hover:text-red-600 disabled:opacity-40 disabled:cursor-default"
          :disabled="!spent"
          data-testid="stats-reset"
          @click="draft = { ...ZERO }"
        >↺ 重置</button>
        <span class="flex-1" />
        <el-button @click="emit('update:modelValue', false)">取消</el-button>
        <el-button type="primary" :disabled="!dirty" data-testid="stats-save" @click="saveStats">確認修改</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
// Free stat points, as a draft until 確認修改: a budget header, one StatPointRow per stat, 重置 / 取消 / 確認修改.
import { computed, ref, watch } from 'vue'
import type { Hero } from '../composables/useData'
import { freePointsTotal, pointsLeft, STAT_KEYS, withBonus, type StatKey, type StatMap } from '../lib/freePoints'
import StatPointRow from './StatPointRow.vue'

const props = defineProps<{
  modelValue: boolean
  hero: Hero | null | undefined
  stats: StatMap | null | undefined
  breakthrough?: number
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'update:stats', stats: StatMap): void
}>()

const ZERO: StatMap = { lea: 0, val: 0, int: 0, pol: 0, cha: 0, spd: 0 }
const STAT_LABELS: Record<StatKey, string> = { lea: '統', val: '武', int: '智', pol: '政', cha: '魅', spd: '速' }
const STAT_NAMES: Record<StatKey, string> = { lea: '統率', val: '武勇', int: '智略', pol: '政務', cha: '魅力', spd: '速度' }

const total = computed(() => freePointsTotal(props.hero, props.breakthrough))
const heroBaseStats = computed<StatMap>(() => ({ ...ZERO, ...props.hero?.stats }))

// The bonus per stat: `opened` is what the dialog opened with, `draft` what the user has made of it.
const opened = ref<StatMap>({ ...ZERO })
const draft = ref<StatMap>({ ...ZERO })
watch(() => props.modelValue, (open) => {
  if (!open) return
  const bonus = { ...ZERO }
  for (const k of STAT_KEYS) bonus[k] = (props.stats?.[k] ?? 0) - heroBaseStats.value[k]
  opened.value = bonus
  draft.value = bonus
})

const left = computed(() => pointsLeft(draft.value, total.value))
const usedShare = computed(() => `${Math.min(100, Math.max(0, ((total.value - left.value) / total.value) * 100))}%`)
// A spread saved over budget (left < 0) keeps its red number.
const budgetState = computed(() => (left.value < 0 ? 'over' : left.value === 0 ? 'done' : 'open'))
const BUDGET_INK = { over: 'text-red-500', done: 'text-emerald-700', open: 'text-amber-800' } as const
const spent = computed(() => STAT_KEYS.some((k) => draft.value[k] !== 0))
const dirty = computed(() => STAT_KEYS.some((k) => draft.value[k] !== opened.value[k]))

const setBonus = (key: StatKey, wanted: number) => {
  draft.value = withBonus(draft.value, key, wanted, total.value)
}

const saveStats = () => {
  const result = { ...ZERO }
  for (const k of STAT_KEYS) result[k] = heroBaseStats.value[k] + draft.value[k]
  emit('update:stats', result)
  emit('update:modelValue', false)
}
</script>

<style>
/* Phones: less padding, so the slider keeps its length (the dialog is teleported to body, hence unscoped). */
@media (max-width: 480px) {
  .stats-dialog {
    --el-dialog-padding-primary: 12px;
  }
}
</style>
