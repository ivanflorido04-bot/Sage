<script setup lang="ts">
import { computed, useId } from 'vue'
import DishIcon from './DishIcon.vue'
import { dishIcons } from '@/lib/dishes'
import type { DishIconId } from '@/lib/nutrition'
import { useLens } from '@/lib/useLens'

// Los iconos en dos filas, con la misma lupa de cristal que las pestañas: se toca o se arrastra.
const model = defineModel<DishIconId>({ required: true })

const name = useId()
const index = computed(() => dishIcons.findIndex(({ id }) => id === model.value))
const { over, held, handlers, style } = useLens(() => dishIcons.length, () => index.value, (i) => (model.value = dishIcons[i]!.id), 2)
</script>

<template>
  <div role="radiogroup" aria-label="Icono" class="rounded-3xl bg-black/25 p-1.5">
    <div class="relative grid touch-pan-y grid-cols-6 select-none" v-bind="handlers">
      <label
        v-for="({ id, label }, i) in dishIcons" :key="id" :title="label"
        class="icon grid h-12 cursor-pointer place-items-center rounded-2xl transition-colors has-focus-visible:outline-2 has-focus-visible:outline-lime"
        :class="i === over ? 'text-lime' : 'text-mist'"
      >
        <input v-model="model" type="radio" :name="name" :value="id" :aria-label="label" class="sr-only" />
        <DishIcon :id="id" class="size-6" />
      </label>
      <span v-glass.soft class="lens glass rounded-[1.125rem]" :class="{ held }" :style="style" aria-hidden="true" />
    </div>
  </div>
</template>

<style scoped>
/* Desde el icono elegido se arrastra en todas direcciones. Desde los demás, en vertical se desplaza la ventana. */
.icon:has(:checked) {
  touch-action: none;
}
</style>
