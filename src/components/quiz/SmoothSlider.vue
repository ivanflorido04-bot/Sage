<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import GlassDrop from '@/components/GlassDrop.vue'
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

// El deslizador del navegador sigue ahí, invisible: se encarga del dedo y del lector de pantalla. Nosotros solo dibujamos.
const held = ref(false)
const done = computed(() => (position.value.value - props.min) / (props.max - props.min))
const left = computed(() => `calc(18px + ${done.value} * (100% - 36px))`) // 36 es el ancho del tirador
const pace = computed(() => (done.value, (position.speed() / (props.max - props.min)) * 4))
</script>

<template>
  <div class="slider-box">
    <span class="track"><span class="flow" :style="{ width: left }" /></span>
    <GlassDrop :left="left" :held="held" :speed="pace" />
    <input
      type="range" class="slider" step="any" :min="min" :max="max" :value="position.value.value"
      :aria-label="label" :aria-valuetext="valueText"
      @pointerdown="held = true" @pointerup="held = false" @pointercancel="held = false" @lostpointercapture="held = false"
      @input="onInput" @change="onChange" @keydown="onKeydown"
    />
  </div>
</template>

<style scoped>
.slider-box {
  position: relative;
  height: 44px;
}
.track {
  position: absolute;
  inset: 18px 0;
  overflow: hidden;
  border-radius: 9px;
  background: rgb(255 255 255 / 0.17);
}
.slider-box:has(:focus-visible) .track {
  outline: 2px solid var(--color-lime);
  outline-offset: 4px;
}
.flow {
  position: absolute;
  inset: 0 auto 0 0;
  background: var(--color-lime);
}
.slider {
  position: relative;
  display: block;
  width: 100%;
  height: 44px;
  appearance: none;
  cursor: pointer;
  opacity: 0;
  touch-action: pan-y;
}
.slider::-webkit-slider-thumb {
  appearance: none;
  width: 36px;
  height: 36px;
}
.slider::-moz-range-thumb {
  width: 36px;
  height: 36px;
  border: 0;
}
</style>
