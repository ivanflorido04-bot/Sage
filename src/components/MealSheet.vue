<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import BaseInput from './BaseInput.vue'
import BaseSheet from './BaseSheet.vue'
import FormError from './FormError.vue'
import SubmitButton from './SubmitButton.vue'
import { mealTypes, parseCalories, type Meal } from '@/lib/meals'
import { useDiaryStore } from '@/stores/diary'

// Si llega una comida, la editamos. Si no, creamos una del tipo indicado.
const props = defineProps<{ meal: Meal | null; type: string }>()
const open = defineModel<boolean>({ required: true })

const diary = useDiaryStore()
const form = reactive({ name: '', calories: '', type: '' })
const errors = reactive({ name: '', calories: '' })
const formError = ref('')
const busy = ref<'save' | 'delete' | null>(null)
const confirmDelete = ref(false)

// Cada vez que se abre, ponemos los datos de partida.
watch(open, (value) => {
  if (!value) return
  form.name = props.meal?.name ?? ''
  form.calories = props.meal ? String(props.meal.calories) : ''
  form.type = props.meal?.meal_type ?? props.type
  errors.name = errors.calories = formError.value = ''
  confirmDelete.value = false
})

async function submit() {
  if (busy.value) return
  const calories = parseCalories(form.calories)
  const name = form.name.trim()
  errors.name = !name ? 'Escribe qué has comido.' : name.length > 120 ? 'Usa como mucho 120 letras.' : ''
  errors.calories = calories === null ? 'Escribe un número entero, por ejemplo 250.' : ''
  if (errors.name || calories === null) return

  const input = { name, calories, meal_type: form.type, eaten_on: props.meal?.eaten_on ?? diary.selectedDay }
  await run('save', () => (props.meal ? diary.updateMeal(props.meal.id, input) : diary.addMeal(input)))
}

async function remove() {
  if (busy.value || !props.meal) return
  // El primer toque pregunta y el segundo borra.
  if (!confirmDelete.value) {
    confirmDelete.value = true
    return
  }
  const { id } = props.meal
  await run('delete', () => diary.deleteMeal(id))
}

async function run(action: 'save' | 'delete', task: () => Promise<void>) {
  busy.value = action
  formError.value = ''
  try {
    await task()
    open.value = false
  } catch {
    formError.value = 'No se ha podido guardar el cambio. Comprueba tu conexión y prueba otra vez.'
  } finally {
    busy.value = null
  }
}
</script>

<template>
  <BaseSheet v-model="open" :title="meal ? 'Editar comida' : 'Añadir comida'">
    <form class="space-y-5" novalidate @submit.prevent="submit">
      <FormError :message="formError" />
      <BaseInput v-model="form.name" label="¿Qué has comido?" autocomplete="off" autofocus :error="errors.name" />
      <BaseInput v-model="form.calories" label="Calorías (kcal)" autocomplete="off" inputmode="numeric" :error="errors.calories" />

      <fieldset>
        <legend class="mb-1.5 text-sm font-semibold">Momento del día</legend>
        <div class="grid grid-cols-4 gap-1 rounded-full bg-white/8 p-1">
          <label
            v-for="option in mealTypes" :key="option.id"
            class="cursor-pointer rounded-full py-2.5 text-center text-[13px] font-semibold text-mist transition-colors has-checked:bg-white/20 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-lime"
          >
            <input v-model="form.type" type="radio" name="meal-type" :value="option.id" class="sr-only" />
            {{ option.label }}
          </label>
        </div>
      </fieldset>

      <SubmitButton :loading="busy === 'save'">{{ meal ? 'Guardar cambios' : 'Añadir' }}</SubmitButton>
      <button
        v-if="meal" type="button" :disabled="busy !== null"
        class="h-11 w-full rounded-full font-semibold text-coral transition-colors hover:bg-white/8"
        @click="remove"
      >
        {{ busy === 'delete' ? 'Borrando…' : confirmDelete ? 'Pulsa otra vez para borrarla' : 'Borrar comida' }}
      </button>
    </form>
  </BaseSheet>
</template>
