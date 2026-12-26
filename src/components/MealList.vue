<script setup lang="ts">
import { computed } from 'vue'
import { formatNumber, mealTypes, sumCalories, type Meal } from '@/lib/meals'
import { useDiaryStore } from '@/stores/diary'

defineEmits<{ add: [type: string]; edit: [meal: Meal] }>()

const diary = useDiaryStore()

const groups = computed(() =>
  mealTypes.map((type) => {
    const meals = diary.dayMeals.filter((meal) => meal.meal_type === type.id)
    return { ...type, meals, total: sumCalories(meals) }
  }),
)
</script>

<template>
  <div class="divide-y divide-white/12">
    <section v-for="group in groups" :key="group.id" class="py-3 first:pt-0 md:py-4">
      <div class="flex items-center gap-3.5">
        <h2 class="flex-1 text-lg font-bold">{{ group.label }}</h2>
        <span v-if="group.meals.length" class="text-mist tabular-nums">{{ formatNumber(group.total) }} kcal</span>
        <button
          type="button" :aria-label="`Añadir a ${group.label}`"
          class="grid size-10 place-items-center rounded-full bg-white/8 text-lime transition-[background-color,transform] hover:bg-white/15 active:scale-90"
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
            class="-ml-3 flex w-[calc(100%-1.875rem)] items-baseline justify-between gap-4 rounded-xl py-1.5 pr-0 pl-3 text-left transition-colors hover:bg-white/6"
            :aria-label="`Editar ${meal.name}, ${meal.calories} kcal`"
            @click="$emit('edit', meal)"
          >
            <span class="min-w-0 break-words">{{ meal.name }}</span>
            <span class="text-mist tabular-nums">{{ formatNumber(meal.calories) }}</span>
          </button>
        </li>
      </TransitionGroup>
      <p v-if="!group.meals.length" class="py-1.5 text-mist">
        {{ diary.loading ? 'Cargando…' : 'Todavía no has apuntado nada' }}
      </p>
    </section>
  </div>
</template>

<style scoped>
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
  /* La que sale deja de ocupar sitio, para que las demás suban a la vez. */
  .meal-leave-active {
    position: absolute;
    width: 100%;
  }
}
</style>
