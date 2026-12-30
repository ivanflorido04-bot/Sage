<script setup lang="ts">
import { dishIcons } from '@/lib/dishes'
import type { DishIconId } from '@/lib/nutrition'

defineProps<{ id: DishIconId }>()
const pathOf = (id: DishIconId) => (dishIcons.find((icon) => icon.id === id) ?? dishIcons[0]!).path
</script>

<template>
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path :d="pathOf(id)" /></svg>
</template>
