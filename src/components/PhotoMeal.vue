<script setup lang="ts">
import { onBeforeUnmount, ref, useTemplateRef } from 'vue'
import PortionList from './PortionList.vue'
import type { Portion } from '@/lib/nutrition'
import { recognizeMeal } from '@/lib/photo'
import { useFoodsStore } from '@/stores/foods'

// `resize` cambia el contenido y hace que la ventana se adapte.
const props = defineProps<{ file: File | null; resize: (update: () => void) => void }>()
const portions = defineModel<Portion[]>({ required: true })
defineEmits<{ search: [] }>()

const foods = useFoodsStore()
const picker = useTemplateRef('picker')
const state = ref<'intro' | 'looking' | 'ready' | 'failed'>(props.file ? 'looking' : 'intro')
const photo = ref('')
const message = ref('')
let current = 0 // para no hacer caso a la respuesta de una foto anterior

async function look(file: File) {
  const request = ++current
  URL.revokeObjectURL(photo.value)
  photo.value = URL.createObjectURL(file)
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
  }
}

function choose(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // para poder elegir la misma otra vez
  if (!file) return
  localStorage.setItem('photo-notice', 'seen')
  props.resize(() => {
    portions.value = []
    state.value = 'looking'
    look(file)
  })
}

if (props.file) look(props.file)
onBeforeUnmount(() => {
  current++
  URL.revokeObjectURL(photo.value)
})
</script>

<template>
  <div>
    <input ref="picker" type="file" accept="image/*" class="hidden" aria-label="Elegir foto" @change="choose" />

    <div v-if="state === 'intro'" class="text-center">
      <p class="text-pretty">Haz una foto a tu plato y te digo qué lleva. Tú lo revisas antes de guardarlo.</p>
      <p class="mt-3 text-sm text-pretty text-mist">
        La foto se envía a NVIDIA, que puede usarla para mejorar sus modelos. Procura que no salgan personas ni documentos.
      </p>
    </div>

    <figure v-else class="photo" :class="{ small: state !== 'looking', looking: state === 'looking' }">
      <img :src="photo" alt="Tu foto" />
    </figure>

    <p v-if="state === 'looking'" class="mt-4 text-center font-semibold" role="status">Mirando tu plato…</p>
    <p v-else-if="state === 'failed'" class="mt-4 text-center text-pretty" role="alert">{{ message }}</p>

    <template v-else-if="state === 'ready'">
      <PortionList v-model="portions" class="mt-4" :resize="resize" />
      <p class="mt-3 text-sm text-pretty text-mist">
        {{ portions.length ? 'Con una foto, las cantidades son aproximadas. Revísalas, y ten en cuenta el aceite o las salsas que no se vean.' : 'Has quitado todo. Prueba con otra foto o búscalo a mano.' }}
      </p>
    </template>

    <div v-if="state !== 'looking'" class="mt-4 grid gap-3" :class="{ 'grid-cols-2': state !== 'intro' }">
      <button type="button" class="glass-button h-12 rounded-full px-2 font-semibold" :class="{ 'glass-lime': state !== 'ready' }" @click="picker?.click()">
        {{ state === 'intro' ? 'Hacer o elegir una foto' : 'Otra foto' }}
      </button>
      <button v-if="state !== 'intro'" type="button" class="glass-button h-12 rounded-full px-2 font-semibold" @click="$emit('search')">Buscar a mano</button>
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
