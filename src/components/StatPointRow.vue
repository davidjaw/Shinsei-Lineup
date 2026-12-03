<template>
  <div class="stat-row" :class="{ up: bonus > 0 }">
    <span class="lb"><b>{{ label }}</b><i>{{ base }}</i></span>
    <div class="capx">
      <button
        type="button" class="end l" :disabled="bonus <= 0" title="把這一項的加點歸零"
        :data-testid="`stats-${statKey}-min`" @click="emit('set', 0)"
      >MIN</button>
      <div class="core">
        <button
          type="button" class="pm" :disabled="bonus <= 0" :aria-label="`${name}減 1`"
          :data-testid="`stats-${statKey}-minus`"
          @pointerdown="startHold(-1, $event)" @pointerup="stopHold" @pointercancel="stopHold" @pointerleave="stopHold"
          @click="keyStep(-1, $event)"
        >−</button>
        <div
          ref="track" class="track" :style="{ '--tick': tick }" :data-testid="`stats-${statKey}-track`"
          @pointerdown="startDrag" @pointermove="moveDrag" @pointerup="endDrag" @pointercancel="endDrag"
          @lostpointercapture="endDrag"
        >
          <span class="groove" />
          <span class="lock" :style="{ width: lockWidth }" />
          <span v-show="bonus > 0" class="fill" :style="{ width: `calc(${at} + 4px)` }" />
          <span class="ticks" />
          <span
            ref="knob" class="knob" :class="{ zero: bonus === 0, neg: bonus < 0 }" :style="{ left: at }"
            role="slider" tabindex="0" aria-valuemin="0" :aria-valuemax="cap" :aria-valuenow="Math.max(0, bonus)"
            :aria-valuetext="shown" :aria-label="`${name}加點`" :data-testid="`stats-${statKey}-slider`"
            @keydown="onKey"
          >{{ shown }}</span>
        </div>
        <button
          type="button" class="pm" :disabled="left <= 0" :aria-label="`${name}加 1`"
          :data-testid="`stats-${statKey}-plus`"
          @pointerdown="startHold(1, $event)" @pointerup="stopHold" @pointercancel="stopHold" @pointerleave="stopHold"
          @click="keyStep(1, $event)"
        >+</button>
      </div>
      <button
        type="button" class="end r" :disabled="left <= 0" title="把還沒分配的加點全部加到這一項"
        :data-testid="`stats-${statKey}-max`" @click="emit('set', cap)"
      >MAX</button>
    </div>
    <span class="res" :data-testid="`stats-${statKey}-result`">{{ base + bonus }}</span>
  </div>
</template>

<script setup lang="ts">
// One stat of the free-point dialog: MIN ( − ( slider ) + ) MAX in one capsule. It only says what the user asks for
// (set to N, step by N); the dialog fits that into the budget (lib/freePoints.ts withBonus) and hands back the bonus.
import { computed, onBeforeUnmount, ref } from 'vue'
import { bonusCap, type StatKey } from '../lib/freePoints'

const props = defineProps<{
  statKey: StatKey
  /** One letter (統) for the row, the full name (統率) for assistive labels. */
  label: string
  name: string
  base: number
  bonus: number
  /** Free points not spent yet, over all stats; `total` is the whole budget, the slider's scale. */
  left: number
  total: number
}>()

const emit = defineEmits<{
  (e: 'set', wanted: number): void
  (e: 'step', delta: number): void
}>()

const cap = computed(() => bonusCap(props.bonus, props.left))
const shown = computed(() => (props.bonus > 0 ? `+${props.bonus}` : String(props.bonus)))
const share = (points: number) => `${(Math.min(1, Math.max(0, points / props.total)) * 100).toFixed(3)}%`
const at = computed(() => share(props.bonus))
// The dashed right end: what the other stats hold, out of this one's reach.
const lockWidth = computed(() => (cap.value < props.total ? `calc(${share(props.total - cap.value)} + 4px)` : '0'))
const tick = computed(() => `${(1000 / props.total).toFixed(3)}%`)

// − / +: one step on press, then repeats that speed up while held (350 ms, then x0.8 down to 40 ms).
let timer: ReturnType<typeof setTimeout> | undefined
const stopHold = () => {
  clearTimeout(timer)
  timer = undefined
}
const canStep = (delta: number) => (delta < 0 ? props.bonus > 0 : props.left > 0)
const startHold = (delta: number, e: PointerEvent) => {
  if (e.button !== 0 || !canStep(delta)) return
  stopHold()
  emit('step', delta)
  let wait = 350
  // A key that turns disabled under the finger may never see the release: a repeat with nothing to do ends the hold.
  const repeat = () => {
    if (!canStep(delta)) return stopHold()
    emit('step', delta)
    wait = Math.max(40, wait * 0.8)
    timer = setTimeout(repeat, wait)
  }
  timer = setTimeout(repeat, wait)
}
// Enter / Space on a key arrives as a click without a pointer (detail 0); a pointer press has stepped already.
const keyStep = (delta: number, e: MouseEvent) => {
  if (e.detail === 0) emit('step', delta)
}
onBeforeUnmount(stopHold)

// The track: a press or a drag asks for the point under the pointer, on the scale 0 .. total.
const track = ref<HTMLElement>()
const knob = ref<HTMLElement>()
let dragging = false
const askAt = (e: PointerEvent) => {
  const box = track.value?.getBoundingClientRect()
  if (!box?.width) return
  emit('set', Math.round(Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)) * props.total))
}
const startDrag = (e: PointerEvent) => {
  if (e.button !== 0) return
  dragging = true
  try {
    track.value?.setPointerCapture?.(e.pointerId)
  } catch {
    // No capture (a synthetic pointer): the drag still follows moves over the track.
  }
  knob.value?.focus({ preventScroll: true })
  askAt(e)
  e.preventDefault()
}
const moveDrag = (e: PointerEvent) => {
  if (dragging) askAt(e)
}
const endDrag = () => {
  dragging = false
}

const KEY_STEPS: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }
const onKey = (e: KeyboardEvent) => {
  if (e.key in KEY_STEPS) emit('step', KEY_STEPS[e.key])
  else if (e.key === 'Home') emit('set', 0)
  else if (e.key === 'End') emit('set', cap.value)
  else return
  e.preventDefault()
}
</script>

<style scoped>
.stat-row {
  --line: var(--el-border-color, #dcdfe6);
  --gold: rgb(var(--color-focus));
  --wash: rgb(var(--color-highlight));
  --seal: theme('colors.amber.800');
  --ink: theme('colors.ink.DEFAULT');
  --off: #c3c8d1;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 3px 0;
  font-variant-numeric: tabular-nums;
}
.lb { display: flex; align-items: baseline; gap: 6px; flex: none; width: 56px; }
.lb b { font-weight: 700; font-size: 15px; color: var(--ink); }
.lb i { font-style: normal; font-size: 12.5px; color: theme('colors.slate.500'); }
.res { flex: none; width: 38px; text-align: right; font-weight: 700; font-size: 14px; color: var(--ink); }
.up .res { color: var(--seal); }

.capx {
  flex: 1; min-width: 0; display: flex; align-items: center; height: 36px;
  border: 1px solid var(--line); border-radius: 18px; background: #fff;
  user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
}
.end {
  flex: none; height: 34px; padding: 0 10px; border: 0; background: none; cursor: pointer;
  font-weight: 700; font-size: 10.5px; line-height: 1; letter-spacing: 0.05em; color: var(--seal);
}
.end.l { border-right: 1px solid rgb(var(--color-divider)); border-radius: 17px 0 0 17px; }
.end.r { border-left: 1px solid rgb(var(--color-divider)); border-radius: 0 17px 17px 0; }
.end:disabled { color: var(--off); cursor: default; }
.core { flex: 1; min-width: 0; display: flex; align-items: center; height: 28px; padding: 0 2px; }
.pm {
  flex: none; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 50%; background: none; cursor: pointer;
  font-weight: 500; font-size: 15px; line-height: 1; color: var(--ink); touch-action: manipulation;
}
.pm:disabled { opacity: 0.35; cursor: default; }
.end:hover:not(:disabled), .pm:hover:not(:disabled) { background: var(--wash); }

/* The side margins hold half of the widest knob ("+100"), so it never covers − or +. */
.track { position: relative; flex: 1; min-width: 60px; height: 28px; margin: 0 21px; cursor: pointer; touch-action: none; }
.groove, .lock, .fill { position: absolute; top: 13px; height: 2px; border-radius: 1px; }
.groove { left: -4px; right: -4px; background: var(--line); }
.lock { right: -4px; background: repeating-linear-gradient(90deg, #fff 0 3px, var(--line) 3px 6px); }
.fill { left: -4px; top: 12px; height: 4px; border-radius: 2px; background: var(--gold); }
.ticks {
  position: absolute; left: 0; right: 0; top: 20px; height: 4px; border-right: 1px solid var(--off);
  background: repeating-linear-gradient(90deg, var(--off) 0 1px, transparent 1px var(--tick));
}
.knob {
  position: absolute; top: 3px; height: 22px; min-width: 36px; padding: 0 6px; transform: translateX(-50%);
  border: 1.5px solid var(--gold); border-radius: 11px; background: #fff;
  font-weight: 700; font-size: 12px; line-height: 19px; text-align: center; white-space: nowrap; color: var(--seal);
}
.knob.zero { border-color: var(--off); color: theme('colors.slate.400'); }
.knob.neg { border-color: theme('colors.red.500'); color: theme('colors.red.500'); }
.knob:focus-visible { outline: 2px solid var(--gold); outline-offset: 1px; }

/* Below Tailwind's sm: no base value, tighter caps and knob, so the capsule fits a 360 px phone. */
@media (max-width: 639px) {
  .stat-row { gap: 6px; }
  .lb { width: 18px; }
  .lb i { display: none; }
  .end { padding: 0 7px; }
  .track { margin: 0 18px; }
  .knob { min-width: 32px; padding: 0 4px; font-size: 11.5px; }
}
</style>
