<script setup lang="ts">
import { computed, ref } from 'vue'
import { formatDecimal } from '@/lib/nutrition'
import { useDrag } from '@/lib/useDrag'
import { useSpring } from '@/lib/useSpring'

// `per` es cuántas marcas hay por unidad: con 10, la regla va de décima en décima.
const props = withDefaults(defineProps<{ label: string; unit: string; min: number; max: number; per?: number }>(), { per: 1 })
const model = defineModel<number>({ required: true })

const GAP = 12 // píxeles entre dos marcas
const position = useSpring(model.value * props.per, // en marcas
  { stiffness: 170, damping: 26 })
const held = ref(false)
let origin = 0

// Guardamos el número y movemos la regla con el mismo valor. No leemos model.value
// justo después de cambiarlo: Vue no lo actualiza hasta que responde el componente padre.
function choose(value: number, push?: number) {
  const chosen = clamp(value)
  model.value = chosen / props.per
  position.to(chosen, push)
}

const clamp = (value: number) => Math.max(props.min * props.per, Math.min(props.max * props.per, value))

// Pasado el límite cuesta cada vez más, como el final de una lista en el iPhone.
function rubber(value: number) {
  const extra = value - clamp(value)
  return clamp(value) + Math.sign(extra) * (6 * (1 - 1 / (Math.abs(extra) / 12 + 1)))
}

const drag = useDrag({
  start() {
    held.value = true
    origin = position.value.value
    position.set(origin) // si estaba en marcha, se para bajo el dedo
  },
  move(distance) {
    position.set(rubber(origin - distance / GAP))
    model.value = clamp(Math.round(position.value.value)) / props.per
  },
  end(_distance, velocity) {
    held.value = false
    // Calculamos dónde acabaría con el impulso, y el muelle la lleva a la marca más cercana.
    const speed = -velocity / GAP
    choose(Math.round(position.value.value + speed * (props.per > 1 ? 0.6 : 0.22)), speed)
  },
})

const steps: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }
function onKeydown(event: KeyboardEvent) {
  const step = steps[event.key]
  if (!step) return
  event.preventDefault()
  choose(Math.round(model.value * props.per) + step)
}

// El número sigue a la regla, también mientras frena.
const shown = computed(() => formatDecimal(clamp(Math.round(position.value.value)) / props.per))
// Las marcas se repiten cada 5, así que solo hace falta moverlas dentro de ese tramo.
const offset = computed(() => `calc(50% - ${(((position.value.value % 5) + 5) % 5) * GAP}px)`)
</script>

<template>
  <div class="text-center">
    <p class="font-semibold text-mist">{{ label }}</p>
    <p class="mt-1 text-[2.9rem] leading-none font-bold tracking-tight tabular-nums transition-transform duration-500 ease-(--spring)" :class="{ 'scale-108': held }">
      {{ shown }}<small class="ml-1.5 text-base font-medium tracking-normal text-mist">{{ unit }}</small>
    </p>
    <div
      class="ruler" role="slider" tabindex="0" :aria-label="label" :aria-valuemin="min" :aria-valuemax="max" :aria-valuenow="model"
      :aria-valuetext="`${formatDecimal(model)} ${unit}`" v-bind="drag" @keydown="onKeydown"
    >
      <div class="marks" :style="{ left: offset }" />
    </div>
  </div>
</template>

<style scoped>
.ruler {
  position: relative;
  height: 58px;
  margin-top: 8px;
  overflow: hidden;
  border-radius: 14px;
  cursor: grab;
  touch-action: pan-y;
  user-select: none;
  mask: linear-gradient(90deg, transparent, #000 25% 75%, transparent);
}
.ruler:active {
  cursor: grabbing;
}
.ruler::after {
  content: '';
  position: absolute;
  top: 0;
  left: calc(50% - 2px);
  width: 4px;
  height: 44px;
  border-radius: 9px;
  background: var(--color-lime);
}
/* Más ancha que la pantalla, y centrada en una marca grande. */
.marks {
  position: absolute;
  top: 0;
  width: 1200px;
  height: 30px;
  margin-left: -601px;
  background:
    repeating-linear-gradient(90deg, rgb(255 255 255 / 0.7) 0 2px, transparent 2px 60px),
    repeating-linear-gradient(90deg, rgb(255 255 255 / 0.28) 0 2px, transparent 2px 12px) 0 0 / 100% 18px no-repeat;
}
</style>
