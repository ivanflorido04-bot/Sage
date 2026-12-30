<script setup lang="ts">
import { computed, ref } from 'vue'
import GlassTabs from './GlassTabs.vue'
import MacroSummary from './MacroSummary.vue'
import { formatNumber } from '@/lib/meals'
import { formatDecimal, parseDecimal, portion, type FoodItem } from '@/lib/nutrition'
import { useCountUp } from '@/lib/useCountUp'

const props = defineProps<{ food: FoodItem; error?: string }>()
// Los gramos elegidos, o null mientras lo escrito no sea válido.
const grams = defineModel<number | null>({ required: true })

const MAX_GRAMS = 10000
const units = computed(() => [
  { id: 'serving', label: `${props.food.serving} (${formatDecimal(props.food.servingGrams)} ${props.food.unit})` },
  { id: 'weight', label: props.food.unit === 'ml' ? 'mililitros' : 'gramos' },
])

// Empezamos en raciones si la cantidad es redonda. Si no, en gramos.
const servings = (grams.value ?? props.food.servingGrams) / props.food.servingGrams
const by = ref(Math.abs(servings * 2 - Math.round(servings * 2)) < 0.001 ? 'serving' : 'weight')
const size = computed(() => (by.value === 'serving' ? props.food.servingGrams : 1))
const text = ref(formatDecimal((grams.value ?? props.food.servingGrams) / size.value))

function read() {
  const amount = parseDecimal(text.value, 0, MAX_GRAMS / size.value)
  // La base de datos guarda décimas de gramo.
  grams.value = amount ? Math.max(0.1, Math.round(amount * size.value * 10) / 10) : null
}

function changeUnit(unit: string) {
  by.value = unit
  // La cantidad es la misma, dicha de otra forma.
  if (grams.value) text.value = formatDecimal(grams.value / size.value)
  read()
}

function step(direction: number) {
  const jump = by.value === 'serving' ? 0.5 : props.food.servingGrams < 20 ? 1 : 10
  const amount = (grams.value ?? 0) / size.value
  // Al siguiente número redondo: de 125 a 130, no a 135.
  const next = direction > 0 ? Math.floor(amount / jump + 1.001) * jump : Math.ceil(amount / jump - 1.001) * jump
  text.value = formatDecimal(Math.min(MAX_GRAMS / size.value, Math.max(jump, next)))
  read()
}

const facts = computed(() => portion(props.food, grams.value ?? 0))
const calories = useCountUp(() => facts.value.calories)
</script>

<template>
  <div>
    <div class="flex items-center justify-between gap-3">
      <button type="button" class="glass-button grid size-12 shrink-0 place-items-center rounded-full text-2xl leading-none text-lime" aria-label="Menos" @click="step(-1)">−</button>
      <input
        v-model="text" inputmode="decimal" autocomplete="off" aria-label="Cantidad" :aria-invalid="!!error"
        class="h-14 w-full min-w-0 rounded-2xl bg-transparent text-center text-[2.7rem] leading-none font-bold tracking-tight tabular-nums focus:bg-white/6 focus:outline-2 focus:outline-lime"
        @input="read" @focus="($event.target as HTMLInputElement).select()"
      />
      <button type="button" class="glass-button grid size-12 shrink-0 place-items-center rounded-full text-2xl leading-none text-lime" aria-label="Más" @click="step(1)">+</button>
    </div>
    <p v-if="error" role="alert" class="mt-1 text-center text-sm text-coral">{{ error }}</p>
    <GlassTabs :model-value="by" class="mt-3" label="Medir en" :options="units" @update:model-value="changeUnit" />

    <div class="mt-5 rounded-3xl bg-black/20 p-4">
      <p class="mb-3 text-center text-3xl font-bold tracking-tight tabular-nums">{{ formatNumber(calories) }} <span class="text-base font-medium tracking-normal text-mist">kcal</span></p>
      <MacroSummary :macros="facts" />
    </div>
    <p v-if="food.kind === 'dish' && !food.mine" class="mt-3 text-sm text-pretty text-mist">Es una receta casera aproximada: la tuya puede variar.</p>
    <p v-else-if="food.kind === 'supplement' && !food.mine" class="mt-3 text-sm text-pretty text-mist">Cada marca es distinta. Para que sea exacto, crea el tuyo con los datos del bote.</p>
  </div>
</template>
