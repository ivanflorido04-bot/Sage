<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { addDays, dayAndMonth, daysBetween, today } from '@/lib/dates'
import { formatDecimal } from '@/lib/nutrition'
import { curve, scale, type TrendPoint } from '@/lib/weight'

// `days` es cuánto tiempo se ve. Al tocar o arrastrar el dedo se elige una pesada.
const props = defineProps<{ points: TrendPoint[]; days: number; goal: number | null }>()
const chosen = defineModel<string | null>({ required: true })

const HEIGHT = 200
const TOP = 10
const BOTTOM = 172
const AXIS = 34 // el hueco de los números, a la derecha

// El ancho real, para que las letras no se encojan en los móviles pequeños.
const box = useTemplateRef('box')
const width = ref(320)
const observer = new ResizeObserver(([entry]) => (width.value = entry!.contentRect.width || width.value))
onMounted(() => observer.observe(box.value!))
onBeforeUnmount(() => observer.disconnect())

const end = today()
const visible = computed(() => props.points.filter(({ day }) => daysBetween(day, end) <= props.days))
// Si llevas poco tiempo, el gráfico empieza en tu primer día y no medio vacío.
const start = computed(() => {
  const first = visible.value[0]?.day ?? end
  return daysBetween(first, end) < 7 ? addDays(end, -7) : first
})
const nearGoal = computed(() => {
  if (props.goal === null || !visible.value.length) return null
  const values = visible.value.map(({ kg }) => kg)
  const [low, high] = [Math.min(...values), Math.max(...values)]
  // Una meta lejana aplastaría la curva: entonces no la dibujamos.
  return Math.max(low - props.goal, props.goal - high) <= Math.max(4, (high - low) * 1.5) ? props.goal : null
})
const axis = computed(() => scale([...visible.value.flatMap(({ kg, trend }) => [kg, trend]), ...(nearGoal.value === null ? [] : [nearGoal.value])]))

const right = computed(() => width.value - AXIS - 8)
const x = (day: string) => 8 + (daysBetween(start.value, day) / daysBetween(start.value, end)) * (right.value - 8)
const y = (kg: number) => TOP + ((axis.value.to - kg) / (axis.value.to - axis.value.from)) * (BOTTOM - TOP)

const path = computed(() => curve(visible.value.map(({ day, trend }) => [x(day), y(trend)])))
const dates = computed(() => {
  const middle = addDays(start.value, Math.round(daysBetween(start.value, end) / 2))
  return [{ at: 8, text: dayAndMonth(start.value), anchor: 'start' }, { at: x(middle), text: dayAndMonth(middle), anchor: 'middle' }, { at: right.value, text: 'hoy', anchor: 'end' }]
})
const marked = computed(() => visible.value.find(({ day }) => day === chosen.value) ?? null)

function choose(event: PointerEvent) {
  const at = event.clientX - box.value!.getBoundingClientRect().left
  const near = visible.value.reduce<TrendPoint | null>((best, point) => (best && Math.abs(x(best.day) - at) <= Math.abs(x(point.day) - at) ? best : point), null)
  if (near) chosen.value = near.day
}
function onDown(event: PointerEvent) {
  if (!event.isPrimary || event.button) return
  box.value!.setPointerCapture(event.pointerId)
  choose(event)
}
const onMove = (event: PointerEvent) => box.value!.hasPointerCapture(event.pointerId) && choose(event)

function onKeydown(event: KeyboardEvent) {
  const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
  if (!move) return
  event.preventDefault()
  const list = visible.value
  const now = chosen.value ? list.findIndex(({ day }) => day === chosen.value) : list.length
  chosen.value = list[Math.max(0, Math.min(list.length - 1, now + move))]?.day ?? null
}
const spoken = computed(() => {
  const point = marked.value ?? visible.value.at(-1)
  return point ? `${dayAndMonth(point.day)}: ${formatDecimal(point.kg)} kg` : 'Sin datos'
})
</script>

<template>
  <div
    ref="box" class="touch-pan-y rounded-2xl outline-offset-4 select-none focus-visible:outline-2 focus-visible:outline-lime" tabindex="0" role="slider" aria-label="Tu peso, día a día"
    :aria-valuemin="1" :aria-valuemax="visible.length" :aria-valuenow="marked ? visible.indexOf(marked) + 1 : visible.length" :aria-valuetext="spoken"
    @pointerdown="onDown" @pointermove="onMove" @keydown="onKeydown"
  >
    <svg class="block w-full" :height="HEIGHT" :viewBox="`0 0 ${width} ${HEIGHT}`" aria-hidden="true">
      <defs><linearGradient id="weight-fill" x2="0" y2="1"><stop stop-color="var(--color-lime)" stop-opacity="0.32" /><stop offset="1" stop-color="var(--color-lime)" stop-opacity="0" /></linearGradient></defs>
      <g v-for="tick in axis.ticks" :key="tick">
        <line x1="0" :x2="width - AXIS" :y1="y(tick)" :y2="y(tick)" stroke="white" stroke-opacity="0.09" />
        <text :x="width" :y="y(tick) + 4" text-anchor="end">{{ tick }}</text>
      </g>
      <text v-for="date in dates" :key="date.anchor" :x="date.at" :y="HEIGHT - 6" :text-anchor="date.anchor">{{ date.text }}</text>
      <line v-if="nearGoal !== null" class="goal" x1="0" :x2="width - AXIS" :y1="y(nearGoal)" :y2="y(nearGoal)" />

      <g :key="days" class="line">
        <path v-if="visible.length > 1" class="area" :d="`${path}V${BOTTOM}H${x(visible[0]!.day)}Z`" fill="url(#weight-fill)" />
        <circle v-for="point in visible" :key="point.day" :cx="x(point.day)" :cy="y(point.kg)" r="2.6" fill="var(--color-mist)" fill-opacity="0.55" />
        <path v-if="visible.length > 1" class="trend" :d="path" pathLength="1" />
      </g>
      <g v-if="marked">
        <line :x1="x(marked.day)" :x2="x(marked.day)" :y1="TOP" :y2="BOTTOM" stroke="white" stroke-opacity="0.4" />
        <circle :cx="x(marked.day)" :cy="y(marked.kg)" r="5.5" fill="white" />
      </g>
      <circle v-else-if="visible.length" class="end" :cx="x(visible.at(-1)!.day)" :cy="y(visible.at(-1)!.trend)" r="5.5" fill="var(--color-lime)" />
    </svg>
  </div>
</template>

<style scoped>
text {
  fill: var(--color-mist);
  font-size: 12px;
}
.goal {
  stroke: #ffbf7a;
  stroke-dasharray: 4 5;
  stroke-width: 1.5;
}
.trend {
  fill: none;
  stroke: var(--color-lime);
  stroke-linecap: round;
  stroke-width: 3;
}
/* La línea se dibuja sola al abrir y al cambiar de periodo. */
@media (prefers-reduced-motion: no-preference) {
  .trend {
    stroke-dasharray: 1;
    animation: draw 800ms cubic-bezier(0.32, 0.72, 0, 1);
  }
  .area,
  .end {
    animation: show 500ms 350ms ease-out backwards;
  }
}
@keyframes draw {
  from {
    stroke-dashoffset: 1;
  }
}
@keyframes show {
  from {
    opacity: 0;
  }
}
</style>
