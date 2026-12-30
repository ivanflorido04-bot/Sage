<script setup lang="ts">
defineProps<{ title?: string; note?: string }>()
</script>

<template>
  <section>
    <h3 v-if="title" class="mb-1.5 px-4 text-[13px] font-semibold text-mist">{{ title }}</h3>
    <div class="divide-y divide-white/10 overflow-hidden rounded-3xl bg-black/25"><slot /></div>
    <p v-if="note" class="mt-2 px-4 text-[13px] text-pretty text-mist">{{ note }}</p>
  </section>
</template>
