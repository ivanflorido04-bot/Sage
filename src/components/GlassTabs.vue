<script setup lang="ts">
import { computed, useId } from 'vue'
import { useLens } from '@/lib/useLens'

// Varias opciones y una lupa de cristal sobre la elegida: se toca o se arrastra.
const props = defineProps<{ label: string; options: { id: string; label: string }[] }>()
const model = defineModel<string>({ required: true })

const name = useId()
const index = computed(() => props.options.findIndex(({ id }) => id === model.value))
const { over, held, handlers, style } = useLens(() => props.options.length, () => index.value, (i) => (model.value = props.options[i]!.id))
</script>

<template>
  <div role="radiogroup" :aria-label="label" class="rounded-full bg-black/25 p-1">
    <div class="relative flex touch-pan-y select-none" v-bind="handlers">
      <label
        v-for="(option, i) in options" :key="option.id"
        class="min-w-0 flex-1 cursor-pointer truncate rounded-full py-2.5 text-center text-[13px] font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-lime"
        :class="i === over ? 'text-white' : 'text-mist'"
      >
        <input v-model="model" type="radio" :name="name" :value="option.id" class="sr-only" />
        {{ option.label }}
      </label>
      <span v-glass.soft class="lens glass rounded-full" :class="{ held }" :style="style" aria-hidden="true" />
    </div>
  </div>
</template>
