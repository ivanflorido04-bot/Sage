<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import BaseInput from './BaseInput.vue'
import DishIconPicker from './DishIconPicker.vue'
import FormError from './FormError.vue'
import PortionList from './PortionList.vue'
import SubmitButton from './SubmitButton.vue'
import { dishInput, dishTotal } from '@/lib/dishes'
import { formatNumber } from '@/lib/meals'
import { formatDecimal, type DishIconId, type FoodItem, type Portion } from '@/lib/nutrition'
import { useFoodsStore } from '@/stores/foods'

// Con `dish` cambiamos uno tuyo. Sin él, creamos uno nuevo.
const props = defineProps<{ dish: FoodItem | null; name: string; note?: string; resize: (update: () => void) => void }>()
const portions = defineModel<Portion[]>({ required: true }) // los ingredientes
const emit = defineEmits<{ saved: [food: FoodItem]; removed: []; add: []; swap: [item: Portion] }>()

const MAX_SERVINGS = 50
const store = useFoodsStore()
const name = ref(props.dish?.name ?? props.name)
const icon = ref<DishIconId>(props.dish?.recipe?.icon ?? 'plate')
const servings = ref(props.dish?.recipe?.servings ?? 1)
const nameError = ref('')
const formError = ref('')
const busy = ref<'save' | 'delete' | null>(null)
const confirmDelete = ref(false)

const total = computed(() => dishTotal(portions.value))
const change = (by: number) => (servings.value = Math.min(MAX_SERVINGS, Math.max(1, servings.value + by)))

// Los avisos se van en cuanto lo corriges.
watch(name, () => (nameError.value = ''))
watch([portions, servings], () => (formError.value = ''), { deep: true })

// Tras añadir un ingrediente, bajamos hasta el botón: así puedes seguir con el siguiente.
const addButton = useTemplateRef('addButton')
defineExpose({
  showAdd: () => {
    const button = addButton.value
    const box = button?.closest('.content')
    if (button && box) box.scrollTop += Math.max(0, button.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom + 24)
  },
})

async function submit() {
  if (busy.value) return
  const title = name.value.trim()
  nameError.value = !title ? 'Ponle un nombre.' : title.length > 120 ? 'Usa como mucho 120 letras.' : ''
  formError.value = !portions.value.length
    ? 'Añade al menos un ingrediente.'
    : portions.value.length > 40 ? 'Caben como mucho 40 ingredientes.'
    : total.value.grams / servings.value > 5000 ? 'Es demasiado para una ración. Pon más raciones.' : ''
  if (nameError.value || formError.value) return

  busy.value = 'save'
  try {
    emit('saved', await store.save(dishInput(title, icon.value, servings.value, portions.value), props.dish?.id))
  } catch {
    formError.value = 'No se ha podido guardar. Comprueba tu conexión y prueba otra vez.'
  } finally {
    busy.value = null
  }
}

async function remove() {
  if (busy.value || !props.dish) return
  if (!confirmDelete.value) {
    confirmDelete.value = true
    return
  }
  busy.value = 'delete'
  try {
    await store.remove(props.dish.id)
    emit('removed')
  } catch {
    formError.value = 'No se ha podido borrar. Comprueba tu conexión y prueba otra vez.'
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <form class="space-y-5" novalidate @submit.prevent="submit">
    <BaseInput v-model="name" label="Nombre" autocomplete="off" :error="nameError" />

    <fieldset>
      <legend class="mb-1.5 text-sm font-semibold">Icono</legend>
      <DishIconPicker v-model="icon" />
    </fieldset>

    <section>
      <h3 class="text-sm font-semibold">Ingredientes</h3>
      <PortionList v-if="portions.length" v-model="portions" :resize="resize" @swap="emit('swap', $event)" />
      <p v-else class="mt-1 text-mist">Busca lo que lleva, uno a uno. Las calorías se suman solas.</p>
      <button ref="addButton" type="button" class="glass-button mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full font-semibold" @click="emit('add')">
        <svg viewBox="0 0 16 16" class="size-4 text-lime" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 2v12M2 8h12" /></svg>
        Añadir ingrediente
      </button>
    </section>

    <div class="flex items-center gap-2">
      <div class="min-w-0 flex-1">
        <p class="font-semibold">Raciones que salen</p>
        <p v-if="portions.length" class="text-sm text-mist tabular-nums">Cada una: {{ formatNumber(Math.round(total.calories / servings)) }} kcal · {{ formatDecimal(total.grams / servings) }} g</p>
      </div>
      <button type="button" class="glass-button round text-lime" aria-label="Menos raciones" @click="change(-1)">−</button>
      <output class="w-8 text-center text-lg font-bold tabular-nums" aria-label="Raciones">{{ servings }}</output>
      <button type="button" class="glass-button round text-lime" aria-label="Más raciones" @click="change(1)">+</button>
    </div>

    <FormError :message="formError" />
    <SubmitButton :loading="busy === 'save'">{{ dish ? 'Guardar cambios' : 'Crear plato' }}</SubmitButton>
    <p v-if="note" class="text-center text-sm text-pretty text-mist">{{ note }}</p>
    <template v-if="dish">
      <button type="button" :disabled="busy !== null" class="h-11 w-full rounded-full font-semibold text-coral transition-colors hover:bg-white/8" @click="remove">
        {{ busy === 'delete' ? 'Borrando…' : confirmDelete ? 'Pulsa otra vez para borrarlo' : 'Borrar plato' }}
      </button>
    </template>
  </form>
</template>

<style scoped>
.round {
  display: grid;
  flex: none;
  width: 2.5rem;
  height: 2.5rem;
  place-items: center;
  border-radius: 50%;
  font-size: 1.25rem;
  line-height: 1;
}
</style>
