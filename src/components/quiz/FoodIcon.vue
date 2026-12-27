<script setup lang="ts">
import { foodPhoto, type Food } from '@/lib/foods'

defineProps<{ food: Food }>()
</script>

<template>
  <img :src="foodPhoto(food)" class="block aspect-square" alt="" draggable="false" />
</template>
