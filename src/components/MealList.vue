<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import DishIcon from './DishIcon.vue'
import PencilIcon from './PencilIcon.vue'
import { addDays, today } from '@/lib/dates'
import { formatNumber, mealTypes, sumCalories, type Meal } from '@/lib/meals'
import { formatDecimal, portionsFromMeals } from '@/lib/nutrition'
import { useDiaryStore } from '@/stores/diary'
import { useFoodsStore } from '@/stores/foods'

const emit = defineEmits<{ add: [type: string]; edit: [meal: Meal]; dish: [type: string, meals: Meal[]] }>()

const diary = useDiaryStore()
const foods = useFoodsStore()

const groups = computed(() =>
  mealTypes.map((type) => {
    const meals = diary.dayMeals.filter((meal) => meal.meal_type === type.id)
    return { ...type, meals, total: sumCalories(meals), again: diary.loading ? [] : fromPrevious(type.id, meals), canBeDish: canBeDish(meals) }
  }),
)

// Lo del día anterior, si en este momento aún no has comido nada. Los suplementos ya tomados no se repiten.
function fromPrevious(type: string, meals: Meal[]) {
  if (meals.some((meal) => foods.byName(meal.name)?.kind !== 'supplement')) return []
  return diary.previousMeals.filter((meal) => meal.meal_type === type && !meals.some(({ name }) => name === meal.name))
}

// Dos o más alimentos se pueden guardar juntos como un plato. Si ya tienes uno con lo mismo, no lo ofrecemos.
function canBeDish(meals: Meal[]) {
  const list = (names: string[]) => [...names].sort().join('|')
  const names = portionsFromMeals(meals, foods.byName).map(({ food }) => food.name)
  return names.length > 1 && !foods.mine.some(({ recipe }) => recipe && list(recipe.ingredients.map(({ name }) => name)) === list(names))
}
const saving = ref<{ type: string; dishes: number } | null>(null) // el último que has querido guardar
const saved = (type: string) => saving.value?.type === type && foods.mine.length > saving.value.dishes
function saveAsDish(type: string, meals: Meal[]) {
  saving.value = { type, dishes: foods.mine.length }
  emit('dish', type, meals)
}

const again = diary.selectedDay === today() ? 'Repetir lo de ayer' : diary.selectedDay === addDays(today(), 1) ? 'Repetir lo de hoy' : 'Repetir lo anterior'

const busy = ref(false)
const failed = ref('') // el momento del día en el que ha fallado
const undo = ref<{ type: string; ids: string[] } | null>(null)
let timer = 0

async function run(type: string, task: () => Promise<void>) {
  if (busy.value) return
  busy.value = true
  failed.value = ''
  try {
    await task()
  } catch {
    failed.value = type
  } finally {
    busy.value = false
  }
}

const repeat = (type: string, meals: Meal[]) => run(type, async () => {
  const copies = meals.map(({ name, calories, grams, unit, protein, carbs, fat }) => ({
    eaten_on: diary.selectedDay, meal_type: type, name, calories, grams, unit, protein, carbs, fat,
  }))
  undo.value = { type, ids: await diary.addMeals(copies) }
  clearTimeout(timer)
  timer = window.setTimeout(() => (undo.value = null), 8000)
})

const takeBack = ({ type, ids }: { type: string; ids: string[] }) => run(type, async () => {
  await diary.deleteMeals(ids)
  undo.value = null
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <div class="divide-y divide-white/12">
    <section v-for="group in groups" :key="group.id" class="py-3 first:pt-0 md:py-4">
      <div class="flex items-center gap-3.5">
        <h2 class="flex-1 text-lg font-bold">{{ group.label }}</h2>
        <span v-if="group.meals.length" class="text-mist tabular-nums">{{ formatNumber(group.total) }} kcal</span>
        <button
          type="button" :aria-label="`Añadir a ${group.label}`"
          class="grid size-10 place-items-center glass-button rounded-full text-lime"
          @click="$emit('add', group.id)"
        >
          <svg viewBox="0 0 16 16" class="size-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 2v12M2 8h12" /></svg>
        </button>
      </div>

      <!-- TransitionGroup anima las comidas que entran, salen o cambian de sitio. -->
      <TransitionGroup name="meal" tag="ul" class="relative">
        <li v-for="meal in group.meals" :key="meal.id">
          <button
            type="button"
            class="-ml-3 flex w-[calc(100%+0.75rem)] items-center gap-3.5 rounded-xl py-1.5 pl-3 text-left transition-colors hover:bg-white/6"
            :aria-label="`Editar ${meal.name}, ${meal.calories} kcal`"
            @click="$emit('edit', meal)"
          >
            <span class="min-w-0 flex-1 break-words">
              <DishIcon v-if="foods.byName(meal.name)?.recipe" :id="foods.byName(meal.name)!.recipe!.icon" class="mr-1 inline size-5 align-[-0.2em] text-lime" />
              {{ meal.name }}
              <span v-if="meal.grams" class="text-sm whitespace-nowrap text-mist">· {{ formatDecimal(meal.grams) }} {{ meal.unit }}</span>
            </span>
            <span class="text-mist tabular-nums">{{ formatNumber(meal.calories) }}</span>
            <PencilIcon class="mx-3 size-4 shrink-0 text-lime" />
          </button>
        </li>
      </TransitionGroup>
      <Transition name="offer" mode="out-in">
        <button
          v-if="group.again.length" type="button" :disabled="busy" class="again glass-button mt-1.5 flex w-full items-center gap-3 rounded-2xl py-2 pr-4 pl-3 text-left"
          @click="repeat(group.id, group.again)"
        >
          <svg viewBox="0 0 24 24" class="size-5 shrink-0 text-lime" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4.5 12a7.5 7.5 0 1 0 2.6-5.7L4.5 8.5M4.5 4v4.5H9" />
          </svg>
          <span class="min-w-0 flex-1">
            <span class="block text-[15px] font-semibold">{{ again }}</span>
            <span class="block truncate text-sm text-mist">{{ group.again.map((meal) => meal.name).join(', ') }}</span>
          </span>
          <span class="shrink-0 text-sm text-mist tabular-nums">{{ formatNumber(sumCalories(group.again)) }} kcal</span>
        </button>
        <button
          v-else-if="undo?.type === group.id && group.meals.some((meal) => undo?.ids.includes(meal.id))" type="button" :disabled="busy"
          class="-ml-3 h-10 rounded-full px-3 text-sm font-semibold text-lime transition-colors hover:bg-white/8" @click="takeBack(undo)"
        >
          Deshacer
        </button>
        <p v-else-if="group.meals.length && saved(group.id)" class="flex h-10 items-center text-sm text-mist" role="status">Guardado en tus platos</p>
        <button
          v-else-if="group.canBeDish" type="button" :aria-label="`Guardar como plato lo de ${group.label}`"
          class="-ml-3 h-10 rounded-full px-3 text-sm font-semibold text-lime transition-colors hover:bg-white/8" @click="saveAsDish(group.id, group.meals)"
        >
          Guardar como plato
        </button>
      </Transition>
      <p v-if="failed === group.id" class="mt-2 text-sm text-coral" role="alert">No se ha podido guardar. Comprueba tu conexión y prueba otra vez.</p>
      <p v-if="!group.meals.length && !group.again.length" class="py-1.5 text-mist">
        {{ diary.loading ? 'Cargando…' : 'Todavía no has apuntado nada' }}
      </p>
    </section>
  </div>
</template>

<style scoped>
.again {
  --grow: 1.015;
}
@media (prefers-reduced-motion: no-preference) {
  .meal-enter-active,
  .meal-leave-active,
  .meal-move {
    transition:
      opacity 260ms ease-out,
      transform 420ms cubic-bezier(0.32, 0.72, 0, 1);
  }
  .meal-enter-from {
    opacity: 0;
    transform: translateY(-8px);
  }
  .meal-leave-to {
    opacity: 0;
    transform: translateX(20px);
  }
  .offer-enter-active,
  .offer-leave-active {
    transition: opacity 180ms ease-out;
  }
  .offer-enter-from,
  .offer-leave-to {
    opacity: 0;
  }
  /* La que sale deja de ocupar sitio, para que las demás suban a la vez. */
  .meal-leave-active {
    position: absolute;
    width: 100%;
  }
}
</style>
