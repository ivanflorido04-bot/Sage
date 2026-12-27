<script setup lang="ts">
import { watch } from 'vue'
import { useSpring } from '@/lib/useSpring'

const props = defineProps<{ label: string; min: number; max: number; step: number; valueText: string }>()
const model = defineModel<number>({ required: true })
// Dónde está el tirador de verdad, con decimales: los dibujos lo siguen.
const emit = defineEmits<{ position: [value: number] }>()

const position = useSpring(model.value)
watch(position.value, (value) => emit('position', value), { immediate: true })

const snap = (value: number) => Math.max(props.min, Math.min(props.max, Math.round(value / props.step) * props.step))

// Mientras arrastras va pegado al dedo. Al soltar, encaja en el valor más cercano.
function onInput(event: Event) {
  position.set(Number((event.target as HTMLInputElement).value))
  model.value = snap(position.value.value)
}

function onChange(event: Event) {
  position.to(snap(Number((event.target as HTMLInputElement).value)))
}

const arrows: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }
function onKeydown(event: KeyboardEvent) {
  const direction = arrows[event.key]
  if (!direction) return
  event.preventDefault()
  const chosen = snap(model.value + direction * props.step)
  model.value = chosen
  position.to(chosen)
}
</script>

<template>
  <input
    type="range" class="slider" step="any" :min="min" :max="max" :value="position.value.value"
    :aria-label="label" :aria-valuetext="valueText" :style="{ '--done': `${((position.value.value - min) / (max - min)) * 100}%` }"
    @input="onInput" @change="onChange" @keydown="onKeydown"
  />
</template>

<style scoped>
.slider {
  display: block;
  width: 100%;
  height: 44px;
  border-radius: 14px;
  appearance: none;
  background: none;
  cursor: pointer;
  touch-action: pan-y;
}
.slider::-webkit-slider-runnable-track {
  height: 10px;
  border-radius: 9px;
  background: linear-gradient(90deg, var(--color-lime) var(--done), rgb(255 255 255 / 0.14) var(--done));
}
.slider::-moz-range-track {
  height: 10px;
  border-radius: 9px;
  background: linear-gradient(90deg, var(--color-lime) var(--done), rgb(255 255 255 / 0.14) var(--done));
}
.slider::-webkit-slider-thumb {
  appearance: none;
  width: 32px;
  height: 32px;
  margin-top: -11px;
  border-radius: 50%;
  background: white;
  box-shadow: 0 2px 10px rgb(0 0 0 / 0.5);
  transition:
    scale 450ms var(--spring-pop),
    background-color 250ms,
    box-shadow 250ms;
}
.slider::-moz-range-thumb {
  width: 32px;
  height: 32px;
  border: 0;
  border-radius: 50%;
  background: white;
}
/* Al cogerlo se vuelve cristal y crece. */
.slider:active::-webkit-slider-thumb {
  scale: 1.3;
  background: rgb(255 255 255 / 0.22);
  box-shadow:
    inset 0 0 0 1px rgb(255 255 255 / 0.55),
    inset 0 2px 6px rgb(255 255 255 / 0.45),
    0 4px 14px rgb(0 0 0 / 0.45);
}
</style>
