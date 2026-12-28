<script setup lang="ts">
import { onBeforeUnmount, ref, useTemplateRef } from 'vue'
import PortionList from './PortionList.vue'
import type { Portion } from '@/lib/nutrition'
import { recognizeMeal } from '@/lib/photo'
import { useFoodsStore } from '@/stores/foods'

// `resize` cambia el contenido y hace que la ventana se adapte.
const props = defineProps<{ resize: (update: () => void) => void }>()
const portions = defineModel<Portion[]>({ required: true })
defineEmits<{ search: []; swap: [item: Portion] }>()

const foods = useFoodsStore()
const camera = useTemplateRef('camera')
const gallery = useTemplateRef('gallery')
// En un ordenador «hacer foto» abriría los archivos igual que el otro botón, así que sobra.
const hasCamera = matchMedia('(pointer: coarse)').matches
const state = ref<'intro' | 'looking' | 'ready' | 'failed'>('intro')
const photo = ref('')
const message = ref('')
const waiting = ref(false) // lleva un rato mirando
let current = 0 // para no hacer caso a la respuesta de una foto anterior

async function look(file: File) {
  const request = ++current
  URL.revokeObjectURL(photo.value)
  photo.value = URL.createObjectURL(file)
  waiting.value = false
  const timer = setTimeout(() => (waiting.value = true), 12_000)
  try {
    const found = await recognizeMeal(file, foods.all)
    if (request !== current) return
    props.resize(() => {
      portions.value = found
      state.value = found.length ? 'ready' : 'failed'
      message.value = 'No veo comida en esta foto. Prueba con otra, más de cerca y con luz.'
    })
  } catch (error) {
    if (request !== current) return
    props.resize(() => {
      state.value = 'failed'
      message.value = (error as Error).message
    })
  } finally {
    clearTimeout(timer)
  }
}

function choose(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // para poder elegir la misma otra vez
  if (!file) return
  props.resize(() => {
    portions.value = []
    state.value = 'looking'
    look(file)
  })
}

// Vuelve al principio, para elegir entre cámara y galería.
function again() {
  props.resize(() => {
    portions.value = []
    state.value = 'intro'
  })
}

onBeforeUnmount(() => {
  current++
  URL.revokeObjectURL(photo.value)
})
</script>

<template>
  <div>
    <!-- capture abre la cámara. Sin él, muchos móviles Android solo enseñan la galería. -->
    <input ref="camera" type="file" accept="image/*" capture="environment" class="hidden" aria-label="Hacer foto" @change="choose" />
    <input ref="gallery" type="file" accept="image/*" class="hidden" aria-label="Elegir foto" @change="choose" />

    <div v-if="state === 'intro'" class="text-center">
      <p class="text-pretty">Haz una foto a tu plato y te digo qué lleva. Tú lo revisas antes de guardarlo.</p>
      <p class="mt-3 text-sm text-pretty text-mist">
        La foto se envía a Groq o, si no responde, a NVIDIA, que puede usarla para mejorar sus modelos. Procura que no salgan personas ni documentos.
      </p>
    </div>

    <figure v-else class="photo" :class="{ small: state !== 'looking', looking: state === 'looking' }">
      <img :src="photo" alt="Tu foto" />
    </figure>

    <p v-if="state === 'looking'" class="mt-4 text-center font-semibold" role="status">{{ waiting ? 'Está tardando un poco. Sigo mirando…' : 'Mirando tu plato…' }}</p>
    <p v-else-if="state === 'failed'" class="mt-4 text-center text-pretty" role="alert">{{ message }}</p>

    <template v-else-if="state === 'ready'">
      <PortionList v-model="portions" class="mt-4" :resize="resize" @swap="$emit('swap', $event)" />
      <p class="mt-3 text-sm text-pretty text-mist">
        {{ portions.length ? 'Con una foto, las cantidades son aproximadas. Si algo no es lo que pone, cámbialo con el lápiz, y ten en cuenta el aceite o las salsas que no se vean.' : 'Has quitado todo. Prueba con otra foto o búscalo a mano.' }}
      </p>
    </template>

    <div v-if="state === 'intro'" class="mt-5 grid gap-3">
      <button v-if="hasCamera" type="button" class="glass-button glass-lime h-13 rounded-full px-2 font-semibold" @click="camera?.click()">Hacer foto</button>
      <button type="button" class="glass-button h-13 rounded-full px-2 font-semibold" :class="{ 'glass-lime': !hasCamera }" @click="gallery?.click()">
        {{ hasCamera ? 'Elegir de la galería' : 'Elegir una foto' }}
      </button>
    </div>
    <div v-else-if="state !== 'looking'" class="mt-4 grid grid-cols-2 gap-3">
      <button type="button" class="glass-button h-12 rounded-full px-2 font-semibold" :class="{ 'glass-lime': state !== 'ready' }" @click="again">
        Otra foto
      </button>
      <button type="button" class="glass-button h-12 rounded-full px-2 font-semibold" @click="$emit('search')">Buscar a mano</button>
    </div>
  </div>
</template>

<style scoped>
.photo {
  position: relative;
  height: 15rem;
  overflow: hidden;
  border-radius: 1.5rem;
}
.photo.small {
  height: 7.5rem;
}
.photo img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
/* Mientras mira, una luz recorre la foto. */
@media (prefers-reduced-motion: no-preference) {
  .looking::after {
    position: absolute;
    inset: 0;
    background: linear-gradient(100deg, transparent 30%, rgb(255 255 255 / 0.35) 50%, transparent 70%);
    content: '';
    animation: sweep 1.7s ease-in-out infinite;
  }
}
@keyframes sweep {
  from {
    transform: translateX(-100%);
  }
  to {
    transform: translateX(100%);
  }
}
</style>
