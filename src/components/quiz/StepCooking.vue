<script setup lang="ts">
import { ref } from 'vue'
import SmoothSlider from './SmoothSlider.vue'
import { useQuizStore } from '@/stores/quiz'

const quiz = useQuizStore()
const minutes = ref<number>(quiz.answers.minutes)
const direction = ref('up')

function change(amount: number) {
  direction.value = amount > 0 ? 'up' : 'down'
  quiz.answers.people = Math.max(1, Math.min(8, quiz.answers.people + amount))
}
</script>

<template>
  <div class="text-center">
    <svg viewBox="-50 -50 100 100" class="item mx-auto block max-h-[20dvh] w-full" aria-hidden="true">
      <circle r="44" fill="#fff" fill-opacity=".07" />
      <circle r="22" fill="none" stroke="#c9e265" stroke-width="44" pathLength="60" transform="rotate(-90)" :stroke-dasharray="`${minutes} 60`" />
      <path v-for="hour in 12" :key="hour" d="M0-41v5" stroke="#fff" stroke-width="2" :transform="`rotate(${hour * 30})`" />
      <path d="M0 0v-40" stroke="#fff" stroke-width="3" stroke-linecap="round" :transform="`rotate(${minutes * 6})`" />
      <circle r="3.5" fill="#fff" />
    </svg>
    <p class="item mt-2 text-[2.9rem] leading-none font-bold tracking-tight tabular-nums" style="--i: 1">
      {{ quiz.answers.minutes }}<small class="ml-1.5 text-base font-medium tracking-normal text-mist">minutos</small>
    </p>
    <SmoothSlider
      v-model="quiz.answers.minutes" class="item mt-1" style="--i: 2" label="Minutos para cocinar" :min="5" :max="60" :step="5"
      :value-text="`${quiz.answers.minutes} minutos`" @position="minutes = $event"
    />
    <div class="item mt-1" style="--i: 3">
      <p class="mb-1.5 font-semibold text-mist">¿Para cuántas personas?</p>
      <div class="flex items-center justify-center gap-5">
        <button type="button" class="glass-button grid size-12 place-items-center rounded-full text-2xl" aria-label="Una menos" @click="change(-1)">−</button>
        <p class="relative h-10 w-20 overflow-hidden text-4xl leading-10 font-bold tabular-nums" aria-live="polite">
          <Transition :name="`roll-${direction}`">
            <span :key="quiz.answers.people" class="absolute inset-0">{{ quiz.answers.people }}</span>
          </Transition>
        </p>
        <button type="button" class="glass-button grid size-12 place-items-center rounded-full text-2xl" aria-label="Una más" @click="change(1)">+</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.roll-up-enter-active,
.roll-up-leave-active,
.roll-down-enter-active,
.roll-down-leave-active {
  transition:
    transform 420ms var(--spring),
    opacity 200ms;
}
.roll-up-enter-from,
.roll-down-leave-to {
  opacity: 0;
  transform: translateY(100%);
}
.roll-up-leave-to,
.roll-down-enter-from {
  opacity: 0;
  transform: translateY(-100%);
}
@media (prefers-reduced-motion: reduce) {
  span {
    transition: none !important;
  }
}
</style>
