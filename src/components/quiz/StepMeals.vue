<script setup lang="ts">
import type { Question } from '@/lib/quiz'
import { useQuizStore } from '@/stores/quiz'

defineProps<{ question: Question }>()
const quiz = useQuizStore()

// Repartimos los momentos por el camino del sol, de este a oeste.
function place(index: number) {
  const angle = Math.PI * (1 - index / 4)
  return { left: `${50 + 39 * Math.cos(angle)}%`, top: `${84 - 64 * Math.sin(angle)}%`, '--i': index }
}
</script>

<template>
  <div class="relative mx-auto aspect-[2/1.3] max-w-95">
    <svg viewBox="0 0 200 112" preserveAspectRatio="none" class="absolute inset-0 size-full" fill="none" stroke-width="2" aria-hidden="true">
      <path d="M20 90A80 72 0 0 1 180 90" stroke="#fff" stroke-opacity=".2" stroke-dasharray="1 6" stroke-linecap="round" />
    </svg>
    <div v-for="(meal, i) in question.options" :key="meal.id" class="item absolute -translate-x-1/2 -translate-y-1/2" :style="place(i)">
      <label class="moment">
        <input v-model="quiz.answers.meals" class="sr-only" type="checkbox" name="meals" :value="meal.id" />
        <span class="sun" />
        {{ meal.label }}
      </label>
    </div>
  </div>
</template>

<style scoped>
.moment {
  display: block;
  width: 78px;
  color: var(--color-mist);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.15;
  text-align: center;
  cursor: pointer;
  transition: color 200ms;
}
.moment:has(:checked) {
  color: white;
}
.sun {
  display: grid;
  place-items: center;
  width: 50px;
  height: 50px;
  margin: 0 auto 4px;
  border: 2px solid rgb(255 255 255 / 0.19);
  border-radius: 50%;
  background: #1c3527;
  transition:
    scale 600ms var(--spring-pop),
    background-color 250ms,
    border-color 250ms,
    box-shadow 400ms;
}
.sun::after {
  content: '';
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: rgb(255 255 255 / 0.25);
  transition:
    scale 600ms var(--spring-pop),
    background-color 250ms;
}
.moment:active .sun {
  scale: 0.88;
}
:checked + .sun {
  scale: 1.1;
  border-color: var(--color-lime);
  background: var(--color-lime);
  box-shadow: 0 0 28px rgb(201 226 101 / 0.45);
}
:checked + .sun::after {
  scale: 0.6;
  background: var(--color-ink);
}
:focus-visible + .sun {
  outline: 2px solid white;
  outline-offset: 3px;
}
</style>
