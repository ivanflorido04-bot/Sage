<script setup lang="ts">
import { computed } from 'vue'
import ProgressRing from './ProgressRing.vue'
import { addDays, longDate, shortDate } from '@/lib/dates'
import { formatNumber } from '@/lib/meals'
import { useLens } from '@/lib/useLens'
import { useDiaryStore } from '@/stores/diary'

const diary = useDiaryStore()

const selected = computed(() => diary.week.indexOf(diary.selectedDay))
const { over, held, handlers, style } = useLens(() => 7, () => selected.value, (index) => diary.selectDay(diary.week[index]!))

const arrow =
  'grid size-8 shrink-0 place-items-center rounded-full text-mist transition-colors hover:bg-white/10 hover:text-white md:size-10'
</script>

<template>
  <nav class="-mx-2 flex items-center md:mx-0" aria-label="Días de la semana">
    <button type="button" :class="arrow" aria-label="Semana anterior" @click="diary.selectDay(addDays(diary.selectedDay, -7))">
      <svg viewBox="0 0 16 16" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg>
    </button>
    <div class="relative flex min-w-0 flex-1 touch-pan-y select-none lg:flex-none" v-bind="handlers">
      <button
        v-for="(day, i) in diary.week" :key="day" type="button"
        class="min-w-0 flex-1 rounded-2xl py-2 text-xs font-semibold transition-colors lg:w-13 lg:flex-none md:text-[13px]"
        :class="i === over ? 'text-white' : 'text-mist hover:text-white'"
        :aria-pressed="day === diary.selectedDay"
        :aria-label="`${longDate(day)}, ${formatNumber(diary.caloriesOn(day))} kcal`"
        @click="diary.selectDay(day)"
      >
        {{ shortDate(day) }}
        <ProgressRing class="mx-auto mt-1.5 size-6 text-lime" :progress="diary.progress(diary.caloriesOn(day))" :thickness="14" />
      </button>
      <span v-glass.soft class="lens glass rounded-2xl" :class="{ held }" :style="style" aria-hidden="true" />
    </div>
    <button type="button" :class="arrow" aria-label="Semana siguiente" @click="diary.selectDay(addDays(diary.selectedDay, 7))">
      <svg viewBox="0 0 16 16" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
    </button>
  </nav>
</template>
