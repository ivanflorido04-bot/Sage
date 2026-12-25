<script setup lang="ts">
defineProps<{ loading: boolean }>()
</script>

<template>
  <button
    type="submit"
    :disabled="loading"
    class="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-lime font-semibold text-ink transition-colors hover:bg-white disabled:opacity-70"
  >
    <span v-if="loading" class="size-4 animate-spin rounded-full border-2 border-ink/30 border-t-ink" aria-hidden="true" />
    <slot />
  </button>
</template>
