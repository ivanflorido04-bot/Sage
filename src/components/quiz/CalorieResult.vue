<script setup lang="ts">
import { computed } from 'vue'
import type { Estimate } from '@/lib/calories'
import MacroSummary from '@/components/MacroSummary.vue'
import { formatNumber } from '@/lib/meals'
import type { Macros } from '@/lib/nutrition'
import { useCountUp } from '@/lib/useCountUp'

const props = defineProps<{ estimate: Estimate; macros: Macros | null }>()
const goal = defineModel<number | null>({ required: true })
defineEmits<{ complete: [] }>()

const STEP = 50
const shown = useCountUp(() => goal.value ?? 0, 900)
const minimum = computed(() => (props.estimate.status === 'ready' ? props.estimate.minimum : 0))

const move = (direction: number) => (goal.value = Math.max(minimum.value, Math.min(6000, goal.value! + direction * STEP)))
</script>

<template>
  <section class="rounded-3xl bg-white/7 p-5 text-center" aria-label="Tu objetivo de calorías">
    <template v-if="estimate.status === 'ready' && goal">
      <p class="font-semibold text-mist">Tu objetivo diario</p>
      <div class="mt-2 flex items-center justify-between gap-2">
        <button type="button" class="glass-button adjust" aria-label="Bajar 50 kcal" :disabled="goal <= minimum" @click="move(-1)">−</button>
        <p class="min-w-0 text-[2.7rem] leading-none font-bold tracking-tight tabular-nums">
          <span aria-hidden="true">{{ formatNumber(shown) }}</span>
          <span class="sr-only" aria-live="polite">{{ goal }}</span>
          <small class="mt-1.5 block text-base font-medium tracking-normal text-mist">kcal</small>
        </p>
        <button type="button" class="glass-button adjust" aria-label="Subir 50 kcal" :disabled="goal >= 6000" @click="move(1)">+</button>
      </div>
      <MacroSummary v-if="macros" :macros="macros" class="mt-5 text-left" />
      <p class="mt-4 text-pretty">Gastas unas {{ formatNumber(estimate.spent) }} kcal al día. {{ estimate.reason }}</p>
      <p class="mt-3 text-sm text-pretty text-mist">
        Es una estimación, no un consejo médico. Si tienes alguna enfermedad, estás embarazada o das el pecho, consúltalo antes con un profesional.
      </p>
    </template>

    <template v-else-if="estimate.status === 'minor'">
      <p class="font-bold">A tu edad no calculamos calorías</p>
      <p class="mt-2 text-pretty text-mist">Tu cuerpo aún está creciendo y necesita su propia medida. Si te preocupa tu alimentación, háblalo con tu médico o con alguien de confianza.</p>
    </template>

    <template v-else>
      <p class="font-bold">Me falta un dato para calcular tus calorías</p>
      <button type="button" class="glass-button mt-3 h-11 rounded-full px-5 font-bold" @click="$emit('complete')">Completarlo</button>
    </template>
  </section>
</template>

<style scoped>
.adjust {
  flex: none;
  width: 3rem;
  height: 3rem;
  border-radius: 50%;
  color: var(--color-lime);
  font-size: 1.6rem;
  line-height: 1;
}
.adjust:disabled {
  opacity: 0.3;
}
</style>
