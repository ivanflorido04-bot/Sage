<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import PortionList from './PortionList.vue'
import type { Portion } from '@/lib/nutrition'
import { understand } from '@/lib/understand'
import type { Dictation } from '@/lib/useDictation'
import { useFoodsStore } from '@/stores/foods'

// `resize` cambia el contenido y hace que la ventana se adapte.
const props = defineProps<{ dictation: Dictation; resize: (update: () => void) => void }>()
const portions = defineModel<Portion[]>({ required: true })
defineEmits<{ search: []; swap: [item: Portion] }>()

const foods = useFoodsStore()
const { supported, listening, heard, error } = props.dictation
const text = ref('')
const unknown = ref<string[]>([])
const message = ref('')
const ready = computed(() => portions.value.length > 0)
// Con la lista hecha, el cuadro de texto solo vuelve si hace falta: así «Añadir» queda a mano.
const writing = computed(() => !ready.value || !supported || listening.value || !!text.value || !!error.value)

// Lo entendido se suma a lo que ya había: puedes ir diciendo cosas poco a poco.
function read(phrase: string) {
  if (!phrase.trim()) return
  const found = understand(phrase, foods.all)
  props.resize(() => {
    portions.value = [...portions.value, ...found.portions]
    unknown.value = found.unknown
    message.value = found.portions.length ? '' : 'No he reconocido ningún alimento. Prueba con otras palabras.'
    text.value = found.portions.length ? '' : phrase
  })
}

function talk() {
  if (listening.value) return props.dictation.done()
  localStorage.setItem('voice-notice', 'seen')
  message.value = ''
  unknown.value = []
  props.dictation.start()
}

// Mientras hablas, se ve lo que va oyendo. Al callarte, lo lee.
watch(heard, (value) => value && (text.value = value))
watch(listening, (on) => {
  if (on) text.value = ''
  else read(heard.value)
})
</script>

<template>
  <div>
    <PortionList v-if="ready" v-model="portions" class="mb-4" :resize="resize" @swap="$emit('swap', $event)" />
    <p v-if="unknown.length && ready" class="mb-4 text-sm text-pretty text-coral" role="status">
      No conozco {{ unknown.map((word) => `«${word}»`).join(', ') }}. Dilo de otra forma o búscalo a mano.
    </p>

    <div v-if="supported" class="flex items-center justify-center text-center" :class="ready ? 'gap-2' : 'flex-col gap-3'">
      <button type="button" class="mic glass-button glass-lime" :class="{ on: listening, small: ready }" :aria-label="listening ? 'Terminar' : ready ? 'Añadir más por voz' : 'Hablar'" @click="talk">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="9" y="3.5" width="6" height="11" rx="3" />
          <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5" />
        </svg>
      </button>
      <p class="font-semibold" role="status">{{ listening ? 'Te escucho…' : ready ? '¿Algo más?' : 'Toca y dime qué has comido' }}</p>
    </div>

    <p v-if="error || message" class="mt-3 text-center text-sm text-pretty text-coral" role="alert">{{ error || message }}</p>

    <textarea
      v-if="writing"
      v-model="text" :readonly="listening" rows="3" maxlength="400" enterkeyhint="done" aria-label="Lo que has comido"
      placeholder="Dos huevos, 150 gramos de arroz y un vaso de leche"
      class="mt-4 block w-full resize-none rounded-3xl border border-white/45 bg-white/8 px-4 py-3 text-base transition-colors placeholder:text-mist/80 hover:border-white/70 focus:outline-2 focus:outline-lime"
      @keydown.enter.prevent="read(text)"
    />
    <div v-if="writing" class="mt-3 grid grid-cols-2 gap-3">
      <button type="button" class="glass-button h-12 rounded-full px-2 font-semibold" @click="$emit('search')">Buscar a mano</button>
      <button type="button" class="glass-button h-12 rounded-full px-2 font-semibold disabled:opacity-45" :disabled="listening || !text.trim()" @click="read(text)">Continuar</button>
    </div>

    <p v-if="!ready" class="mt-4 text-center text-[13px] text-pretty text-mist">
      {{ supported ? 'El dictado es el de tu navegador, que puede enviar el audio a su fabricante para pasarlo a texto. La app no lo guarda.' : 'Este navegador no permite dictar en la web. Escríbelo, o usa el micrófono de tu teclado.' }}
    </p>
  </div>
</template>

<style scoped>
.mic {
  display: grid;
  width: 5.5rem;
  height: 5.5rem;
  margin: 0.75rem;
  place-items: center;
  border-radius: 50%;
}
.mic.small {
  width: 3.5rem;
  height: 3.5rem;
  margin: 0.25rem;
}
.mic svg {
  width: 46%;
}

/* Mientras escucha, salen ondas del botón. */
.mic.on {
  box-shadow: 0 0 0 0.5rem rgb(206 230 106 / 0.18);
}
@media (prefers-reduced-motion: no-preference) {
  .mic {
    transition: width 380ms ease-out, height 380ms ease-out;
  }
  .mic.on {
    animation: wave 1.5s ease-out infinite;
  }
}
@keyframes wave {
  from {
    box-shadow: 0 0 0 0 rgb(206 230 106 / 0.45), 0 0 0 0 rgb(206 230 106 / 0.25);
  }
  to {
    box-shadow: 0 0 0 0.75rem rgb(206 230 106 / 0), 0 0 0 1.4rem rgb(206 230 106 / 0);
  }
}
</style>
