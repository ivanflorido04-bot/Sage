<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import BaseInput from './BaseInput.vue'
import FormError from './FormError.vue'
import GlassTabs from './GlassTabs.vue'
import SubmitButton from './SubmitButton.vue'
import { formatDecimal, parseDecimal, type FoodItem } from '@/lib/nutrition'
import { useFoodsStore } from '@/stores/foods'

// Con `food` cambiamos uno tuyo. Sin él, creamos uno nuevo.
const props = defineProps<{ food: FoodItem | null; name: string }>()
const emit = defineEmits<{ saved: [food: FoodItem]; removed: [] }>()

const store = useFoodsStore()
const value = (key: 'calories' | 'protein' | 'carbs' | 'fat') => (props.food ? formatDecimal(props.food[key]) : '')
const form = reactive({
  name: props.food?.name ?? props.name,
  kind: props.food?.kind === 'supplement' ? 'supplement' : 'food',
  unit: props.food?.unit ?? 'g',
  per: 'hundred', // de qué cantidad son los datos de la etiqueta
  serving: props.food ? formatDecimal(props.food.servingGrams) : '',
  calories: value('calories'), protein: value('protein'), carbs: value('carbs'), fat: value('fat'),
})
const errors = reactive({ name: '', serving: '', calories: '', protein: '', carbs: '', fat: '' })
const formError = ref('')
const busy = ref<'save' | 'delete' | null>(null)
const confirmDelete = ref(false)

const kinds = [{ id: 'food', label: 'Alimento' }, { id: 'supplement', label: 'Suplemento' }]
const units = [{ id: 'g', label: 'Gramos' }, { id: 'ml', label: 'Mililitros' }]
const pers = computed(() => [{ id: 'hundred', label: `Por 100 ${form.unit}` }, { id: 'serving', label: 'Por ración' }])

async function submit() {
  if (busy.value) return
  const name = form.name.trim()
  const perServing = form.per === 'serving'
  // Si los datos son por 100, la ración se puede dejar vacía.
  const serving = !form.serving.trim() && !perServing ? 100 : parseDecimal(form.serving, 0.1, 5000)
  const read = (key: 'protein' | 'carbs' | 'fat') => (form[key].trim() ? parseDecimal(form[key], 0, 5000) : 0)
  const calories = parseDecimal(form.calories, 0, 20000)
  const [protein, carbs, fat] = [read('protein'), read('carbs'), read('fat')]

  errors.name = !name ? 'Escribe un nombre.' : name.length > 120 ? 'Usa como mucho 120 letras.' : ''
  errors.serving = serving === null ? 'Escribe cuánto pesa una ración, por ejemplo 30.' : ''
  errors.calories = calories === null ? 'Escribe las kcal. Si no tiene, pon 0.' : ''
  errors.protein = protein === null ? 'No es un número.' : ''
  errors.carbs = carbs === null ? 'No es un número.' : ''
  errors.fat = fat === null ? 'No es un número.' : ''
  formError.value = ''
  if (Object.values(errors).some(Boolean) || serving === null || calories === null || protein === null || carbs === null || fat === null) return

  // Lo guardamos todo por 100, venga como venga en la etiqueta.
  const factor = perServing ? 100 / serving : 1
  const input = {
    name, kind: form.kind, unit: form.unit, serving_grams: Math.round(serving * 10) / 10,
    calories: calories * factor, protein: protein * factor, carbs: carbs * factor, fat: fat * factor,
  }
  // En 100 g no caben más de 100 g de macros, ni más kcal que en 100 g de aceite.
  if (input.protein + input.carbs + input.fat > 101 || input.calories > 1000) {
    formError.value = perServing
      ? 'Los números no cuadran con lo que pesa la ración. Revisa la etiqueta.'
      : `Es demasiado para 100 ${form.unit}. Si los datos son de una ración, elige «Por ración».`
    return
  }
  for (const key of ['protein', 'carbs', 'fat'] as const) input[key] = Math.min(100, input[key])

  busy.value = 'save'
  try {
    emit('saved', await store.save(input, props.food?.id))
  } catch {
    formError.value = 'No se ha podido guardar. Comprueba tu conexión y prueba otra vez.'
  } finally {
    busy.value = null
  }
}

async function remove() {
  if (busy.value || !props.food) return
  if (!confirmDelete.value) {
    confirmDelete.value = true
    return
  }
  busy.value = 'delete'
  try {
    await store.remove(props.food.id)
    emit('removed')
  } catch {
    formError.value = 'No se ha podido borrar. Comprueba tu conexión y prueba otra vez.'
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <form class="space-y-4" novalidate @submit.prevent="submit">
    <FormError :message="formError" />
    <GlassTabs v-model="form.kind" label="Tipo" :options="kinds" />
    <BaseInput v-model="form.name" label="Nombre" autocomplete="off" :error="errors.name" />
    <div class="grid grid-cols-2 items-end gap-3">
      <BaseInput v-model="form.serving" :label="`Una ración (${form.unit})`" autocomplete="off" inputmode="decimal" :error="errors.serving" />
      <GlassTabs v-model="form.unit" class="self-start" :class="$style.unit" label="Unidad" :options="units" />
    </div>
    <fieldset>
      <legend class="mb-1.5 text-sm font-semibold">Los datos de la etiqueta son</legend>
      <GlassTabs v-model="form.per" label="Los datos de la etiqueta son" :options="pers" />
    </fieldset>
    <div class="grid grid-cols-2 gap-3">
      <BaseInput v-model="form.calories" label="Calorías (kcal)" autocomplete="off" inputmode="decimal" :error="errors.calories" />
      <BaseInput v-model="form.protein" label="Proteína (g)" autocomplete="off" inputmode="decimal" :error="errors.protein" />
      <BaseInput v-model="form.carbs" label="Hidratos (g)" autocomplete="off" inputmode="decimal" :error="errors.carbs" />
      <BaseInput v-model="form.fat" label="Grasa (g)" autocomplete="off" inputmode="decimal" :error="errors.fat" />
    </div>
    <SubmitButton :loading="busy === 'save'">{{ food ? 'Guardar cambios' : 'Crear' }}</SubmitButton>
    <button
      v-if="food" type="button" :disabled="busy !== null"
      class="h-11 w-full rounded-full font-semibold text-coral transition-colors hover:bg-white/8" @click="remove"
    >
      {{ busy === 'delete' ? 'Borrando…' : confirmDelete ? 'Pulsa otra vez para borrarlo' : 'Borrar alimento' }}
    </button>
  </form>
</template>

<style module>
/* A la altura del campo de al lado, que lleva su título encima. */
.unit {
  margin-top: 1.625rem;
}
</style>
