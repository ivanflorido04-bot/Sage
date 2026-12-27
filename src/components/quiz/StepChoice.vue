<script setup lang="ts">
import { computed } from 'vue'
import type { Option, Question } from '@/lib/quiz'

const props = defineProps<{ question: Question; multiple?: boolean; columns?: boolean }>()
const model = defineModel<string | string[]>({ required: true })
const emit = defineEmits<{ picked: [] }>()

const options = computed<Option[]>(() => [...(props.question.options ?? []), ...(props.question.none ? [props.question.none] : [])])
const isChosen = (id: string) => (Array.isArray(model.value) ? model.value.includes(id) : model.value === id)

function choose(id: string) {
  if (!Array.isArray(model.value)) {
    model.value = id
    return
  }
  const none = props.question.none?.id
  if (model.value.includes(id)) model.value = model.value.filter((other) => other !== id)
  else if (id === none) model.value = [id]
  else model.value = [...model.value.filter((other) => other !== none), id]
}

// Con el dedo o el ratón, elegir ya pasa a la siguiente. Con las flechas del
// teclado no, porque hay que poder recorrer las opciones. detail es 0 con teclado.
function onClick(event: MouseEvent) {
  if (!props.multiple && event.detail > 0) emit('picked')
}
</script>

<template>
  <div class="grid gap-2.5" :class="columns ? 'grid-cols-2' : ''">
    <label
      v-for="(option, i) in options" :key="option.id" class="item choice" :class="{ 'col-span-2': option.id === question.none?.id }"
      :style="{ '--i': i }" @click="onClick"
    >
      <input
        class="sr-only" :type="multiple ? 'checkbox' : 'radio'" :name="question.id" :value="option.id" :checked="isChosen(option.id)"
        @change="choose(option.id)" @click.stop
      />
      <span class="min-w-0 flex-1">{{ option.label }}</span>
      <svg viewBox="0 0 16 16" class="tick" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 5" pathLength="1" /></svg>
    </label>
  </div>
</template>
