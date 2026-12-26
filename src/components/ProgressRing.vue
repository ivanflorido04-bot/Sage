<script setup lang="ts">
defineProps<{ progress: number; thickness: number }>()
</script>

<template>
  <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" :stroke-width="thickness" class="-rotate-90" aria-hidden="true">
    <circle cx="50" cy="50" :r="50 - thickness / 2" stroke-opacity=".18" />
    <circle
      class="fill"
      cx="50" cy="50" :r="50 - thickness / 2"
      pathLength="100" stroke-linecap="round"
      :style="{ strokeDasharray: `${progress} 100`, opacity: progress > 0 ? 1 : 0 }"
    />
  </svg>
</template>

<style scoped>
/* Al cambiar el valor, el anillo se rellena o se vacía con suavidad. */
.fill {
  transition:
    stroke-dasharray 900ms cubic-bezier(0.32, 0.72, 0, 1),
    opacity 200ms;
}
@media (prefers-reduced-motion: reduce) {
  .fill {
    transition: none;
  }
}
</style>
