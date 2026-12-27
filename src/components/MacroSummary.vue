<script setup lang="ts">
import { computed } from 'vue'
import { formatDecimal, type Macros } from '@/lib/nutrition'
import { useCountUp } from '@/lib/useCountUp'

const props = defineProps<{ macros: Macros; goals?: Macros | null }>()

// useCountUp cuenta números enteros: trabajamos en décimas de gramo.
const tenths = (key: keyof Macros) => useCountUp(() => Math.round(props.macros[key] * 10))
const shown = { protein: tenths('protein'), carbs: tenths('carbs'), fat: tenths('fat') }

// La barra reparte las calorías, no los gramos: 1 g de grasa aporta 9 kcal y los demás 4.
const parts = computed(() => [
  { key: 'protein' as const, label: 'Proteína', color: '#c9e265', calories: props.macros.protein * 4 },
  { key: 'carbs' as const, label: 'Hidratos', color: '#ffc27a', calories: props.macros.carbs * 4 },
  { key: 'fat' as const, label: 'Grasa', color: '#8fc7ff', calories: props.macros.fat * 9 },
])
const empty = computed(() => parts.value.every(({ calories }) => !calories))
</script>

<template>
  <div>
    <!-- Con objetivos, una barra para cada macro. Sin ellos, cómo se reparten las calorías. -->
    <div v-if="goals" class="grid grid-cols-3 gap-2" aria-hidden="true">
      <span v-for="part in parts" :key="part.key" class="h-2 overflow-hidden rounded-full bg-white/10">
        <span class="fill" :style="{ width: `${Math.min(100, (macros[part.key] / Math.max(1, goals[part.key])) * 100)}%`, background: part.color }" />
      </span>
    </div>
    <div v-else class="flex h-2 gap-0.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
      <span
        v-for="part in parts" :key="part.key" class="part"
        :style="{ flexGrow: empty ? 0 : part.calories, background: part.color }"
      />
    </div>
    <dl class="mt-3 grid grid-cols-3 gap-2">
      <div v-for="part in parts" :key="part.key" class="min-w-0">
        <dt class="flex items-center gap-1.5 text-[13px] text-mist">
          <span class="size-2 shrink-0 rounded-full" :style="{ background: part.color }" aria-hidden="true" />
          {{ part.label }}
        </dt>
        <dd class="mt-0.5 text-lg font-bold tabular-nums">{{ formatDecimal(shown[part.key].value / 10) }} g</dd>
        <dd v-if="goals" class="text-[13px] text-mist tabular-nums">de {{ goals[part.key] }} g</dd>
      </div>
    </dl>
  </div>
</template>

<style scoped>
.part {
  flex-basis: 0;
  min-width: 0;
  transition: flex-grow 700ms var(--spring);
}
.fill {
  display: block;
  height: 100%;
  border-radius: 99px;
  transition: width 700ms var(--spring);
}
@media (prefers-reduced-motion: reduce) {
  .part,
  .fill {
    transition: none;
  }
}
</style>
