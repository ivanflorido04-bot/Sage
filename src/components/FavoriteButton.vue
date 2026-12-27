<script setup lang="ts">
import { computed, ref } from 'vue'
import { formatDecimal, type FoodItem } from '@/lib/nutrition'
import { useDiaryStore } from '@/stores/diary'

const props = defineProps<{ food: FoodItem; grams: number | null }>()

const diary = useDiaryStore()
const message = ref('')

const saved = computed(() => diary.favorites.find(({ name }) => name === props.food.name))
// Es favorito, pero ahora has puesto otra cantidad.
const changed = computed(() => !!saved.value && !!props.grams && saved.value.grams !== props.grams)
const label = computed(() => {
  if (changed.value) return `Cambiar mi favorito a ${formatDecimal(props.grams!)} ${props.food.unit}`
  return saved.value ? 'En favoritos' : 'Añadir a favoritos'
})

async function toggle() {
  const { name } = props.food
  const others = diary.favorites.filter((favorite) => favorite.name !== name)
  const mine = { name, grams: props.grams ?? props.food.servingGrams }
  message.value = ''
  if (!saved.value && others.length >= 50) {
    message.value = 'Ya tienes 50 favoritos. Quita alguno para añadir este.'
    return
  }
  try {
    // Si solo cambia la cantidad, se queda en su sitio.
    if (changed.value) await diary.saveFavorites(diary.favorites.map((favorite) => (favorite.name === name ? mine : favorite)))
    else await diary.saveFavorites(saved.value ? others : [...others, mine])
  } catch {
    message.value = 'No se ha podido guardar. Comprueba tu conexión y prueba otra vez.'
  }
}
</script>

<template>
  <div class="text-center">
    <button
      type="button" :disabled="!diary.profileReady" :aria-pressed="!!saved"
      class="mx-auto flex h-10 items-center gap-2 rounded-full px-4 font-semibold text-lime transition-colors hover:bg-white/8 disabled:opacity-50"
      @click="toggle"
    >
      <svg viewBox="0 0 24 24" class="star size-5.5 shrink-0" :class="{ on: saved }" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
        <path d="m12 3.6 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
      </svg>
      {{ label }}
    </button>
    <p v-if="message" role="alert" class="text-sm text-pretty text-coral">{{ message }}</p>
  </div>
</template>

<style scoped>
.star.on {
  fill: currentColor;
}
@media (prefers-reduced-motion: no-preference) {
  .star {
    transition: fill 200ms ease-out;
  }
  .star.on {
    animation: pop 520ms var(--spring-pop);
  }
}
@keyframes pop {
  from {
    scale: 0.6;
  }
}
</style>
