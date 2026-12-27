<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import SmoothSlider from './SmoothSlider.vue'
import { movementLevels } from '@/lib/quiz'
import { reducedMotion } from '@/lib/useSpring'
import { useQuizStore } from '@/stores/quiz'

const quiz = useQuizStore()
const level = ref<number>(quiz.answers.movement)
const path = ref('')
let frame = 0
let last = 0
let phase = 0

// La onda avanza sin parar: cuanto más te mueves, más alta, más junta y más rápida.
function draw(now = 0) {
  const seconds = last ? Math.min(0.05, (now - last) / 1000) : 0
  last = now
  phase += seconds * (1.2 + level.value * 2.6)
  const height = 3 + level.value * 11
  const waves = 2 + level.value * 1.6
  let d = ''
  for (let x = 4; x <= 296; x += 4) {
    const edge = Math.sin((Math.PI * x) / 300) // se calma en los extremos
    const y = 45 + height * edge * Math.sin((x / 300) * waves * 2 * Math.PI - phase)
    d += `${d ? 'L' : 'M'}${x} ${y.toFixed(1)}`
  }
  path.value = d
  frame = requestAnimationFrame(draw)
}

function onPosition(value: number) {
  level.value = value
  if (reducedMotion()) {
    draw()
    cancelAnimationFrame(frame)
  }
}

onMounted(() => {
  if (!reducedMotion()) draw()
})
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <div>
    <svg viewBox="0 0 300 90" class="item mx-auto block max-h-[24dvh] w-full" fill="none" stroke="#c9e265" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path :d="path" />
    </svg>
    <div class="item relative h-24 text-center" style="--i: 1" aria-live="polite">
      <Transition name="swap">
        <div :key="quiz.answers.movement" class="absolute inset-x-0 top-2">
          <p class="text-xl font-bold">{{ movementLevels[quiz.answers.movement]!.label }}</p>
          <p class="text-mist">{{ movementLevels[quiz.answers.movement]!.text }}</p>
        </div>
      </Transition>
    </div>
    <SmoothSlider
      v-model="quiz.answers.movement" class="item" style="--i: 2" label="Nivel de movimiento" :min="0" :max="3" :step="1"
      :value-text="movementLevels[quiz.answers.movement]!.label" @position="onPosition"
    />
  </div>
</template>
