<script setup lang="ts">
// Un interruptor como los de iOS. Por debajo es una casilla normal: funciona con teclado y lector de pantalla.
const on = defineModel<boolean>({ required: true })
defineProps<{ label: string; hint?: string }>()
</script>

<template>
  <label class="flex cursor-pointer items-center justify-between gap-4 py-2.5">
    <span class="min-w-0 break-words">
      <span class="font-semibold">{{ label }}</span>
      <span v-if="hint" class="block text-sm text-mist">{{ hint }}</span>
    </span>
    <input v-model="on" type="checkbox" role="switch" class="switch" />
  </label>
</template>

<style scoped>
.switch {
  position: relative;
  flex: none;
  width: 3.75rem;
  height: 1.75rem;
  cursor: pointer;
  appearance: none;
  border-radius: 1rem;
  background: rgb(255 255 255 / 0.16);
  box-shadow: inset 0 1px 4px rgb(0 0 0 / 0.25);
}
.switch::before {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: 2.25rem;
  height: calc(100% - 4px);
  border-radius: inherit;
  background: #fff;
  box-shadow: 0 1px 4px rgb(0 0 0 / 0.3);
}
.switch:checked {
  background: var(--color-lime);
}
.switch:checked::before {
  translate: calc(1.5rem - 4px);
}
.switch:focus-visible {
  outline: 2px solid var(--color-lime);
  outline-offset: 3px;
}
@media (prefers-reduced-motion: no-preference) {
  .switch {
    transition: background-color 260ms ease-out;
  }
  .switch::before {
    transition:
      translate 480ms var(--spring-pop),
      scale 300ms ease-out;
  }
  /* Al pulsar, el botón se hincha como una gota. */
  .switch:active::before {
    scale: 1.12;
  }
}
</style>
