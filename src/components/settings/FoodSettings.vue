<script setup lang="ts">
import { computed } from 'vue'
import DishIcon from '../DishIcon.vue'
import SettingsGroup from './SettingsGroup.vue'
import SettingsRow from './SettingsRow.vue'
import { formatNumber } from '@/lib/meals'
import { portion, type FoodItem } from '@/lib/nutrition'
import { useFoodsStore } from '@/stores/foods'

defineEmits<{ food: [food: FoodItem | null]; dish: [dish: FoodItem | null] }>()

const foods = useFoodsStore()
const groups = computed(() => {
  const mine = [...foods.mine].sort((a, b) => a.name.localeCompare(b.name, 'es'))
  return [
    { title: 'Platos', items: mine.filter((food) => food.recipe) },
    { title: 'Alimentos', items: mine.filter((food) => !food.recipe && food.kind !== 'supplement') },
    { title: 'Suplementos', items: mine.filter((food) => food.kind === 'supplement') },
  ].filter(({ items }) => items.length)
})
</script>

<template>
  <div class="space-y-4">
    <p v-if="foods.failed" class="text-coral" role="alert">No se han podido cargar tus alimentos. Recarga la página y prueba otra vez.</p>
    <p v-else-if="!groups.length" class="text-pretty text-mist">Aquí verás los platos y alimentos que crees, para cambiarlos o borrarlos.</p>
    <SettingsGroup v-for="group in groups" :key="group.title" :title="group.title">
      <SettingsRow
        v-for="food in group.items" :key="food.id" :label="food.name" :value="`${formatNumber(portion(food, food.servingGrams).calories)} kcal`"
        @click="food.recipe ? $emit('dish', food) : $emit('food', food)"
      >
        <span class="flex items-center gap-3"><DishIcon v-if="food.recipe" :id="food.recipe.icon" class="size-6 shrink-0 text-lime" /><span class="min-w-0">{{ food.name }}</span></span>
      </SettingsRow>
    </SettingsGroup>
    <p v-if="groups.length" class="px-4 text-[13px] text-pretty text-mist">Las calorías son de una ración. Si cambias algo, lo que ya has apuntado se queda como está.</p>
    <div class="grid grid-cols-2 gap-3">
      <button type="button" class="glass-button h-12 rounded-full px-2 font-semibold" @click="$emit('food', null)">Crear alimento</button>
      <button type="button" class="glass-button glass-lime h-12 rounded-full px-2 font-semibold" @click="$emit('dish', null)">Crear plato</button>
    </div>
  </div>
</template>
