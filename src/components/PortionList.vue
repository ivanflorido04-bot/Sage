<script setup lang="ts">
import { computed } from 'vue'
import MacroSummary from './MacroSummary.vue'
import { formatNumber } from '@/lib/meals'
import { formatDecimal, parseDecimal, portion, type Portion } from '@/lib/nutrition'
import { useCountUp } from '@/lib/useCountUp'

// Lo que ha entendido la app, para revisarlo antes de guardar. Lo usan la voz y la foto.
const props = defineProps<{ resize: (update: () => void) => void }>()
const portions = defineModel<Portion[]>({ required: true })

const setGrams = (item: Portion, grams: number) => (item.grams = Math.max(1, Math.min(3000, Math.round(grams))))
function type(item: Portion, event: Event) {
  const input = event.target as HTMLInputElement
  const grams = parseDecimal(input.value, 1, 3000)
  if (grams) setGrams(item, grams)
  input.value = String(item.grams) // si no era válido, vuelve al anterior
}
// Al cambiar de alimento, cambia también su ración, salvo que ya hayas puesto tú los gramos.
function swap(item: Portion, event: Event) {
  const id = (event.target as HTMLSelectElement).value
  const before = item.options!.find(({ food }) => food.id === item.food.id)!
  const next = item.options!.find(({ food }) => food.id === id)!
  props.resize(() => {
    if (item.grams === before.grams) item.grams = next.grams
    item.food = next.food
  })
}
const remove = (item: Portion) => props.resize(() => (portions.value = portions.value.filter((other) => other !== item)))

const total = computed(() =>
  portions.value.reduce(
    (sum, { food, grams }) => {
      const facts = portion(food, grams)
      return { calories: sum.calories + facts.calories, protein: sum.protein + facts.protein, carbs: sum.carbs + facts.carbs, fat: sum.fat + facts.fat }
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  ),
)
const calories = useCountUp(() => total.value.calories)
</script>

<template>
  <div>
    <ul class="divide-y divide-white/12">
      <li v-for="item in portions" :key="item.id" class="py-3">
        <div class="flex items-start justify-between gap-3">
          <p class="min-w-0 font-semibold break-words">
            <!-- Si has dicho "leche", aquí eliges cuál. El menú es el del propio móvil. -->
            <label v-if="item.options && item.options.length > 1" class="choice">
              {{ item.food.name }}
              <svg viewBox="0 0 24 24" class="inline size-4 text-lime" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 10 4-4 4 4M8 14l4 4 4-4" /></svg>
              <select :value="item.food.id" :aria-label="`Cambiar ${item.food.name}`" @change="swap(item, $event)">
                <option v-for="{ food } in item.options" :key="food.id" :value="food.id">{{ food.name }}</option>
              </select>
            </label>
            <template v-else>{{ item.food.name }}</template>
            <span v-if="item.estimated" class="block text-[13px] font-normal text-mist">Valores estimados por la IA</span>
          </p>
          <p class="shrink-0 tabular-nums">{{ formatNumber(portion(item.food, item.grams).calories) }} kcal</p>
        </div>
        <div class="mt-2 flex items-center gap-2">
          <button type="button" class="glass-button round text-lime" :aria-label="`Menos ${item.food.name}`" @click="setGrams(item, item.grams - 10)">−</button>
          <label class="flex items-center gap-1 text-mist">
            <input
              :value="formatDecimal(item.grams)" inputmode="numeric" autocomplete="off" :aria-label="`Cantidad de ${item.food.name}`"
              class="h-10 w-16 rounded-xl bg-black/25 text-center text-base font-semibold text-white tabular-nums focus:outline-2 focus:outline-lime"
              @change="type(item, $event)"
            />
            {{ item.food.unit }}
          </label>
          <button type="button" class="glass-button round text-lime" :aria-label="`Más ${item.food.name}`" @click="setGrams(item, item.grams + 10)">+</button>
          <button type="button" class="ml-auto h-10 rounded-full px-3 text-sm font-semibold text-coral hover:bg-white/8" :aria-label="`Quitar ${item.food.name}`" @click="remove(item)">Quitar</button>
        </div>
      </li>
    </ul>
    <div v-if="portions.length" class="mt-2 rounded-3xl bg-black/20 p-4">
      <p class="mb-3 text-center text-3xl font-bold tracking-tight tabular-nums">{{ formatNumber(calories) }} <span class="text-base font-medium tracking-normal text-mist">kcal</span></p>
      <MacroSummary :macros="total" />
    </div>
  </div>
</template>

<style scoped>
.round {
  display: grid;
  flex: none;
  width: 2.5rem;
  height: 2.5rem;
  place-items: center;
  border-radius: 50%;
  font-size: 1.25rem;
  line-height: 1;
}

/* El menú va invisible encima del nombre: se ve nuestro diseño y se abre el del sistema. */
.choice {
  position: relative;
  display: block;
}
.choice select {
  position: absolute;
  inset: -0.25rem 0;
  width: 100%;
  cursor: pointer;
  opacity: 0;
  font-size: 1rem;
}
.choice option {
  color: #000;
}
.choice:has(select:focus-visible) {
  border-radius: 0.5rem;
  outline: 2px solid var(--color-lime);
}
</style>
