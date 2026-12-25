<script setup lang="ts">
defineProps<{ open: boolean }>()
</script>

<template>
  <svg
    class="eye size-6" :class="{ open }" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"
  >
    <path d="M3 12c2.5 4 5.5 6 9 6s6.5-2 9-6" />
    <!-- El párpado es la misma curva hacia arriba. Al cerrar se da la vuelta y cae sobre la otra. -->
    <path class="lid" vector-effect="non-scaling-stroke" d="M3 12c2.5-4 5.5-6 9-6s6.5 2 9 6" />
    <circle class="iris" cx="12" cy="12" r="2.8" />
    <path class="lashes" d="M5.8 15.8 4.3 17.7M12 18v2.4M18.2 15.8l1.5 1.9" />
  </svg>
</template>

<style scoped>
.lid,
.iris,
.lashes {
  transform-origin: 12px 12px;
  transition:
    transform 320ms cubic-bezier(0.32, 0.72, 0, 1),
    opacity 200ms ease-out;
}

/* Cerrado */
.lid {
  transform: scaleY(-1);
}
.iris {
  transform: scaleY(0);
  opacity: 0;
}

/* Abierto */
.open .lid,
.open .iris {
  transform: none;
  opacity: 1;
}
.open .lashes {
  transform: scale(0.8);
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .lid,
  .iris,
  .lashes {
    transition: none;
  }
}
</style>
