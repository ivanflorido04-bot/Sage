<script setup lang="ts">
import { onMounted, watch } from 'vue'
import SmoothSlider from './SmoothSlider.vue'
import basketBack from '@/assets/basket-back.webp'
import basketFront from '@/assets/basket-front.webp'
import { foodPhoto } from '@/lib/foods'
import { useBasket } from '@/lib/useBasket'
import { useQuizStore } from '@/stores/quiz'

const quiz = useQuizStore()

// En el orden en que caen, con el radio de cada uno.
const { pieces, fill } = useBasket([
  { food: 'broccoli', size: 15 },
  { food: 'tomato', size: 13 },
  { food: 'avocado', size: 13 },
  { food: 'carrot', size: 11 },
  { food: 'lemon', size: 11 },
  { food: 'leaf', size: 13 },
  { food: 'cucumber', size: 11 },
  { food: 'avocado', size: 12 },
  { food: 'broccoli', size: 13 },
  { food: 'tomato', size: 11 },
  { food: 'lemon', size: 10 },
])

// De 15 € (3 alimentos) a 120 € (los 11).
const amount = (euros: number) => Math.round(3 + ((euros - 15) / 105) * 8)

onMounted(() => fill(amount(quiz.answers.budget)))
watch(() => amount(quiz.answers.budget), (count) => fill(count))
</script>

<template>
  <div class="text-center">
    <svg viewBox="0 0 200 134" class="item mx-auto block max-h-[max(5rem,min(25dvh,calc(100dvh-29rem)))] w-full overflow-visible" aria-hidden="true">
      <defs>
        <!-- Por debajo del borde solo se ve lo que cabe dentro de la cesta. -->
        <clipPath id="basket-inside"><path d="M-40-200H240V60H165A65 14 0 0 1 35 60H-40Z" /></clipPath>
      </defs>
      <image :href="basketBack" width="200" height="140" />
      <g clip-path="url(#basket-inside)">
        <image
          v-for="piece in pieces" :key="piece.id" class="basket-food" :href="foodPhoto(piece.food)" :opacity="Math.max(0, piece.opacity)"
          :width="piece.size * 2.5" :height="piece.size * 2.5" :x="piece.size * -1.25" :y="piece.size * -1.25"
          :transform="`translate(${piece.x.toFixed(2)} ${piece.y.toFixed(2)}) rotate(${piece.angle.toFixed(1)})`"
        />
      </g>
      <image :href="basketFront" width="200" height="140" />
    </svg>
    <p class="item mt-2 text-[2.9rem] leading-none font-bold tracking-tight tabular-nums" style="--i: 1">
      {{ quiz.answers.budget }}<small class="ml-1.5 text-base font-medium tracking-normal text-mist">€ a la semana</small>
    </p>
    <SmoothSlider
      v-model="quiz.answers.budget" class="item mt-3" style="--i: 2" label="Euros por persona y semana" :min="15" :max="120" :step="5"
      :value-text="`${quiz.answers.budget} euros`"
    />
  </div>
</template>
