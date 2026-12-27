<script setup lang="ts">
import { computed } from 'vue'
import MacroSummary from './MacroSummary.vue'
import ProgressRing from './ProgressRing.vue'
import { formatNumber } from '@/lib/meals'
import { useCountUp } from '@/lib/useCountUp'
import { useDiaryStore } from '@/stores/diary'

defineEmits<{ add: []; editGoal: [] }>()

const diary = useDiaryStore()

// Con objetivo mostramos lo que queda. Sin él, lo que llevas.
const main = computed(() => {
  if (!diary.goal) return { value: diary.consumed, label: 'kcal hoy' }
  const left = diary.goal - diary.consumed
  return left >= 0 ? { value: left, label: 'kcal restantes' } : { value: -left, label: 'kcal de más' }
})

const mainShown = useCountUp(() => main.value.value)
const consumedShown = useCountUp(() => diary.consumed)
</script>

<template>
  <section
    class="grid grid-cols-[9.25rem_1fr] items-center gap-5 rounded-[1.75rem] border border-white/15 bg-linear-to-b from-white/8 to-white/4 p-4 md:block md:rounded-4xl md:p-8"
    aria-label="Resumen del día"
  >
    <div class="day-ring relative md:mx-auto md:mb-6 md:w-58">
      <ProgressRing class="block w-full text-lime" :progress="diary.progress(diary.consumed)" :thickness="9" />
      <p class="absolute inset-0 flex flex-col items-center justify-center">
        <span class="text-4xl font-bold tracking-tight tabular-nums md:text-[3.375rem] md:leading-none">{{ formatNumber(mainShown) }}</span>
        <span class="text-[13px] text-mist md:mt-1 md:text-base">{{ main.label }}</span>
      </p>
    </div>

    <!-- En móvil ocupa todo el ancho, debajo del anillo y las cifras. -->
    <div class="order-last col-span-2 md:mb-6">
      <MacroSummary :macros="diary.macros" :goals="diary.goals" />
      <p v-if="diary.withoutMacros" class="mt-3 text-[13px] text-pretty text-mist">
        {{ diary.withoutMacros === 1 ? 'Falta una comida apuntada' : `Faltan ${diary.withoutMacros} comidas apuntadas` }} solo con calorías.
      </p>
    </div>

    <div>
      <dl class="space-y-3 md:mb-6 md:flex md:justify-between md:space-y-0">
        <div class="flex flex-col-reverse">
          <dt class="text-sm text-mist">consumidas</dt>
          <dd class="text-xl font-bold tabular-nums">{{ formatNumber(consumedShown) }}</dd>
        </div>
        <div v-if="diary.goal" class="flex flex-col-reverse md:text-right">
          <dt class="text-sm text-mist">objetivo</dt>
          <dd class="text-xl font-bold tabular-nums">{{ formatNumber(diary.goal) }}</dd>
        </div>
        <button
          v-else-if="!diary.loading && !diary.failed" type="button"
          class="-ml-2 rounded-full px-2 py-1 text-left font-semibold text-lime hover:bg-white/8 md:ml-0"
          @click="$emit('editGoal')"
        >
          Poner objetivo
        </button>
      </dl>
      <button
        type="button"
        class="hidden h-12 w-full glass-button glass-lime rounded-full font-semibold md:block"
        @click="$emit('add')"
      >
        Añadir comida
      </button>
    </div>
  </section>
</template>
