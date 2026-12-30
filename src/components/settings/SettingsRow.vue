<script setup lang="ts">
import { RouterLink } from 'vue-router'
import SettingsIcon, { type SettingsIconId } from './SettingsIcon.vue'

// Una fila que lleva a otra pantalla. Con `to` es un enlace; sin él, un botón.
defineProps<{ label: string; icon?: SettingsIconId; value?: string | number; to?: { name: string }; disabled?: boolean }>()
</script>

<template>
  <component
    :is="to ? RouterLink : 'button'" v-bind="to ? { to } : { type: 'button', disabled }"
    class="row flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left max-[359px]:gap-2 max-[359px]:px-3 transition-colors hover:bg-white/5 active:bg-white/10 disabled:opacity-45"
  >
    <SettingsIcon v-if="icon" :id="icon" class="size-6 shrink-0 text-lime" />
    <span class="min-w-0 flex-1 font-medium break-words"><slot>{{ label }}</slot></span>
    <span v-if="value !== undefined" class="max-w-1/2 shrink-0 truncate text-[15px] text-mist tabular-nums">{{ value }}</span>
    <svg viewBox="0 0 8 14" class="h-3.5 w-2 shrink-0 text-mist/60" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m1 1 6 6-6 6" /></svg>
  </component>
</template>
