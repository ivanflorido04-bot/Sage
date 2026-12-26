<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import EyeIcon from './EyeIcon.vue'
import { useDecrypt } from '@/lib/useDecrypt'

// Los atributos extra (autofocus, inputmode...) van al <input>, no al <div> de fuera.
defineOptions({ inheritAttrs: false })

const props = defineProps<{
  label: string
  type?: 'text' | 'email' | 'password'
  autocomplete?: string
  hint?: string
  error?: string
}>()

// defineModel conecta el campo con el v-model del componente que lo usa.
const model = defineModel<string>({ required: true })

const id = useId()
const isPassword = computed(() => props.type === 'password')

const eyeOpen = ref(false) // lo que muestra el ojo: cambia al pulsar
const visible = ref(false) // si el campo enseña el texto: cambia al acabar la animación
const inputType = computed(() => (isPassword.value && visible.value ? 'text' : (props.type ?? 'text')))

const { display, play, stop } = useDecrypt()

function toggle() {
  eyeOpen.value = !eyeOpen.value
  play(model.value, eyeOpen.value, showResult)
}

function showResult() {
  visible.value = eyeOpen.value
}

// Si escribes a mitad de la animación, la cortamos y mostramos el resultado.
function finishNow() {
  if (display.value === null) return
  stop()
  showResult()
}
</script>

<template>
  <div class="text-left">
    <label :for="id" class="mb-1.5 block text-sm font-semibold">{{ label }}</label>
    <div class="relative">
      <input
        v-bind="$attrs"
        :id="id"
        v-model="model"
        :type="inputType"
        :autocomplete="autocomplete"
        :aria-invalid="!!error"
        :aria-describedby="error || hint ? `${id}-help` : undefined"
        class="h-12 w-full rounded-full border bg-white/8 px-5 text-base transition-colors focus:outline-2 focus:outline-offset-0 focus:outline-lime"
        :class="[
          error ? 'border-coral' : 'border-white/45 hover:border-white/70',
          { 'pr-14': isPassword, decrypting: display !== null },
        ]"
        @input="finishNow"
      />
      <!-- Durante la animación, este texto se ve en lugar del texto del campo. -->
      <span
        v-if="display !== null"
        class="pointer-events-none absolute inset-y-0 right-14 left-5 flex items-center overflow-hidden border-l border-transparent text-base whitespace-pre"
        aria-hidden="true"
      >{{ display }}</span>
      <!-- mousedown.prevent: el cursor se queda en el campo y no se cierra el teclado del móvil -->
      <button
        v-if="isPassword"
        type="button"
        class="absolute top-1 right-1 grid size-10 place-items-center rounded-full text-lime transition-colors hover:bg-white/10"
        :aria-label="eyeOpen ? 'Ocultar contraseña' : 'Mostrar contraseña'"
        @mousedown.prevent
        @click="toggle"
      >
        <EyeIcon :open="eyeOpen" />
      </button>
    </div>
    <p v-if="error || hint" :id="`${id}-help`" class="mt-1.5 text-sm" :class="error ? 'text-coral' : 'text-mist'">
      {{ error || hint }}
    </p>
  </div>
</template>

<style scoped>
/* Esconde el texto real mientras se ve la animación. */
.decrypting {
  -webkit-text-fill-color: transparent !important;
  caret-color: transparent;
}
</style>
