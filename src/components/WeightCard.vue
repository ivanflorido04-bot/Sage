<script setup lang="ts">
import { computed } from 'vue'
import { daysBetween } from '@/lib/dates'
import { formatDecimal } from '@/lib/nutrition'
import { changeText, curve } from '@/lib/weight'
import { useWeightStore } from '@/stores/weight'

defineEmits<{ open: [] }>()
const weight = useWeightStore()

const WIDTH = 130
const HEIGHT = 56
// La tendencia de los últimos tres meses, en pequeño.
const line = computed(() => {
  const last = weight.latest
  const recent = last ? weight.points.filter(({ day }) => daysBetween(day, last.day) <= 91) : []
  if (recent.length < 2) return null
  const days = daysBetween(recent[0]!.day, last!.day)
  const trends = recent.map(({ trend }) => trend)
  const low = Math.min(...trends)
  const span = Math.max(1, Math.max(...trends) - low) // con menos de un kilo de cambio, no exageramos la curva
  const dots = recent.map(({ day, trend }): [number, number] => [
    4 + (daysBetween(recent[0]!.day, day) / days) * (WIDTH - 12), 8 + (1 - (trend - low) / span) * (HEIGHT - 20),
  ])
  return { path: curve(dots), start: dots[0]!, end: dots.at(-1)! }
})
</script>

<template>
  <button
    type="button" class="card flex min-h-29 w-full items-center justify-between gap-4 rounded-[1.75rem] border border-white/15 bg-linear-to-b from-white/8 to-white/4 px-4 py-3 text-left hover:border-white/30"
    @click="weight.state === 'failed' ? weight.load() : $emit('open')"
  >
    <span class="min-w-0">
      <span class="block font-bold">Peso</span>
      <template v-if="weight.latest">
        <span class="block text-3xl leading-tight font-bold tracking-tight tabular-nums">{{ formatDecimal(weight.latest.kg) }}<small class="ml-1 text-[15px] font-medium tracking-normal text-mist">kg</small></span>
        <span class="block text-sm text-pretty text-mist">{{ changeText(weight.points) }}</span>
      </template>
      <span v-else class="mt-0.5 block text-sm text-pretty text-mist">
        {{ weight.state === 'loading' ? 'Cargando…' : weight.state === 'failed' ? 'No se ha podido cargar. Toca para reintentar.' : 'Apúntalo una o dos veces por semana y verás cómo evoluciona.' }}
      </span>
    </span>
    <svg v-if="line" :width="WIDTH" :height="HEIGHT" :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" class="shrink-0" aria-hidden="true">
      <defs><linearGradient id="weight-mini" x2="0" y2="1"><stop stop-color="var(--color-lime)" stop-opacity="0.3" /><stop offset="1" stop-color="var(--color-lime)" stop-opacity="0" /></linearGradient></defs>
      <path :d="`${line.path}V${HEIGHT}H${line.start[0]}Z`" fill="url(#weight-mini)" />
      <path :d="line.path" fill="none" stroke="var(--color-lime)" stroke-width="2.5" stroke-linecap="round" />
      <circle :cx="line.end[0]" :cy="line.end[1]" r="4" fill="var(--color-lime)" />
    </svg>
    <span v-else-if="weight.state === 'ready'" class="glass-button grid size-10 shrink-0 place-items-center rounded-full text-lime" aria-hidden="true">
      <svg viewBox="0 0 16 16" class="size-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 2v12M2 8h12" /></svg>
    </span>
  </button>
</template>

<style scoped>
.card {
  transition:
    scale 520ms var(--spring-pop),
    border-color 200ms;
}
.card:active {
  scale: 1.015;
}
@media (prefers-reduced-motion: reduce) {
  .card,
  .card:active {
    scale: none;
  }
}
</style>
