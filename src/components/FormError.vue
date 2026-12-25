<script setup lang="ts">
defineProps<{ message: string }>()
</script>

<template>
  <!-- role="alert" hace que los lectores de pantalla lo lean al aparecer -->
  <p v-if="message" role="alert" class="rounded-xl bg-[#fdebe7] px-4 py-3 text-left text-sm text-tomato">{{ message }}</p>
</template>
