<script setup lang="ts">
import { computed, nextTick, reactive, ref, useTemplateRef, watch } from 'vue'
import BaseInput from './BaseInput.vue'
import BaseSheet from './BaseSheet.vue'
import FavoriteButton from './FavoriteButton.vue'
import FoodForm from './FoodForm.vue'
import FoodPortion from './FoodPortion.vue'
import FoodSearch from './FoodSearch.vue'
import FormError from './FormError.vue'
import GlassTabs from './GlassTabs.vue'
import PhotoMeal from './PhotoMeal.vue'
import SubmitButton from './SubmitButton.vue'
import VoiceMeal from './VoiceMeal.vue'
import { mealTypes, parseCalories, type Meal } from '@/lib/meals'
import { foodFromMeal, portion, type FoodItem, type Portion } from '@/lib/nutrition'
import { useDictation } from '@/lib/useDictation'
import { useDiaryStore } from '@/stores/diary'
import { useFoodsStore } from '@/stores/foods'

// Si llega una comida, la editamos. Si no, creamos una del tipo indicado.
const props = defineProps<{ meal: Meal | null; type: string }>()
const open = defineModel<boolean>({ required: true })

// La ventana va por pasos: buscar → cantidad, con desvíos para decirlo por voz, hacer una foto, crear un alimento o escribir solo las calorías.
type Step = 'search' | 'portion' | 'voice' | 'photo' | 'create' | 'manual'

const diary = useDiaryStore()
const foods = useFoodsStore()
const sheet = useTemplateRef('sheet')
const step = ref<Step>('search')
const food = ref<FoodItem | null>(null)
const grams = ref<number | null>(null)
const file = ref<File | null>(null)
const portions = ref<Portion[]>([]) // lo que ha entendido por la voz o la foto
const dictation = useDictation()
const editingFood = ref(false)
const form = reactive({ name: '', calories: '', type: '' })
// La voz y la foto proponen varios alimentos de una vez.
const several = computed(() => step.value === 'voice' || step.value === 'photo')
const errors = reactive({ name: '', calories: '', grams: '' })
const formError = ref('')
const busy = ref<'save' | 'delete' | null>(null)
const confirmDelete = ref(false)

const title = computed(() => {
  if (step.value === 'create') return editingFood.value ? 'Editar alimento' : 'Crear alimento'
  if (step.value === 'voice') return 'Por voz'
  if (step.value === 'photo') return 'Tu plato'
  if (step.value === 'portion') return food.value!.name
  return props.meal ? 'Editar comida' : 'Añadir comida'
})
// Al editar una comida, lo primero que se ve ya es su cantidad: no hay a dónde volver.
const canGoBack = computed(() => step.value !== 'search' && (!props.meal || step.value === 'create'))

// Cada vez que se abre, ponemos los datos de partida.
watch(open, (value) => {
  dictation.stop()
  if (!value) return
  const { meal } = props
  food.value = meal && foodFromMeal(meal, foods.byName(meal.name))
  grams.value = meal?.grams ?? null
  step.value = !meal ? 'search' : food.value ? 'portion' : 'manual'
  form.name = meal?.name ?? ''
  form.calories = meal ? String(meal.calories) : ''
  form.type = meal?.meal_type ?? props.type
  clear()
})

function clear() {
  errors.name = errors.calories = errors.grams = formError.value = ''
  confirmDelete.value = false
}

function go(next: Step, prepare?: () => void) {
  if (next !== 'voice') dictation.stop()
  return sheet.value?.resize(async () => {
    prepare?.()
    clear()
    step.value = next
    await nextTick()
  })
}

function pick(item: FoodItem) {
  go('portion', () => {
    food.value = item
    // Si es favorito, con la cantidad que guardaste.
    grams.value = diary.favorites.find(({ name }) => name === item.name)?.grams ?? item.servingGrams
  })
}

// El momento del día en el que se apuntan los favoritos.
const place = computed(() => mealTypes.find(({ id }) => id === form.type)?.label ?? '')
async function addNow(item: FoodItem, amount: number) {
  await diary.addMeal({ meal_type: form.type, eaten_on: diary.selectedDay, name: item.name, grams: amount, unit: item.unit, ...portion(item, amount) })
  foods.remember(item.name)
}

const openPhoto = (picked: File | null) => go('photo', () => {
  file.value = picked
  portions.value = []
})
// El micrófono se enciende aquí mismo, dentro del toque: algunos navegadores no lo permiten después.
function openVoice() {
  if (localStorage.getItem('voice-notice')) dictation.start()
  go('voice', () => (portions.value = []))
}
// La voz y la foto cambian de aspecto sin cambiar de paso.
const resize = (update: () => void) => {
  sheet.value?.resize(async () => {
    update()
    await nextTick()
  })
}
const create = (name: string) => go('create', () => {
  form.name = name
  editingFood.value = false
})
const editFood = () => go('create', () => (editingFood.value = true))
const back = () => go(step.value === 'create' && editingFood.value ? 'portion' : 'search')

async function submit() {
  if (busy.value) return
  const place = { meal_type: form.type, eaten_on: props.meal?.eaten_on ?? diary.selectedDay }

  if (step.value === 'portion') {
    const item = food.value!
    errors.grams = grams.value ? '' : 'Escribe una cantidad, por ejemplo 1,5.'
    if (!grams.value) return
    const facts = portion(item, grams.value)
    if (parseCalories(String(facts.calories)) === null) {
      errors.grams = 'Es demasiada cantidad.'
      return
    }
    return save({ ...place, name: item.name, grams: grams.value, unit: item.unit, ...facts })
  }

  if (several.value) {
    const inputs = portions.value.map(({ food: item, grams: amount }) => ({ ...place, name: item.name, unit: item.unit, grams: amount, ...portion(item, amount) }))
    const tooMuch = inputs.find(({ calories }) => parseCalories(String(calories)) === null)
    if (tooMuch) {
      formError.value = `Es demasiada cantidad de ${tooMuch.name}.`
      return
    }
    return run('save', async () => {
      await diary.addMeals(inputs)
      inputs.forEach(({ name }) => foods.remember(name))
    })
  }

  const calories = parseCalories(form.calories)
  const name = form.name.trim()
  errors.name = !name ? 'Escribe qué has comido.' : name.length > 120 ? 'Usa como mucho 120 letras.' : ''
  errors.calories = calories === null ? 'Escribe un número entero, por ejemplo 250.' : ''
  if (errors.name || calories === null) return
  return save({ ...place, name, calories })
}

function save(input: Parameters<typeof diary.addMeal>[0]) {
  return run('save', async () => {
    if (props.meal) await diary.updateMeal(props.meal.id, input)
    else await diary.addMeal(input)
    foods.remember(input.name)
  })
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
  <BaseSheet ref="sheet" v-model="open" :title="title" :back="canGoBack" @back="back">
    <FoodSearch v-if="step === 'search'" class="step" :place="place" :add-now="addNow" @pick="pick" @create="create" @photo="openPhoto" @voice="openVoice" @manual="(name) => go('manual', () => (form.name = name))" />
    <FoodForm v-else-if="step === 'create'" class="step" :food="editingFood ? food : null" :name="form.name" @saved="pick" @removed="go('search')" />

    <form v-else :key="step" class="step space-y-5" novalidate @submit.prevent="submit">
      <FormError :message="formError" />
      <template v-if="step === 'portion'">
        <FoodPortion :key="food!.id" v-model="grams" :food="food!" :error="errors.grams" />
        <FavoriteButton v-if="foods.byName(food!.name)" class="-mt-1" :food="food!" :grams="grams" />
        <button v-if="food!.mine && !meal" type="button" class="-mt-2 h-10 w-full font-semibold text-lime" @click="editFood">Editar este alimento</button>
      </template>
      <PhotoMeal v-else-if="step === 'photo'" v-model="portions" :file="file" :resize="resize" @search="go('search')" />
      <VoiceMeal v-else-if="step === 'voice'" v-model="portions" :dictation="dictation" :resize="resize" @search="go('search')" />
      <template v-else>
        <BaseInput v-model="form.name" label="¿Qué has comido?" autocomplete="off" autofocus :error="errors.name" />
        <BaseInput v-model="form.calories" label="Calorías (kcal)" autocomplete="off" inputmode="numeric" :error="errors.calories" />
      </template>

      <fieldset v-if="!several || portions.length">
        <legend class="mb-1.5 text-sm font-semibold">Momento del día</legend>
        <GlassTabs v-model="form.type" label="Momento del día" :options="mealTypes" />
      </fieldset>

      <SubmitButton v-if="!several || portions.length" :loading="busy === 'save'">{{ meal ? 'Guardar cambios' : several && portions.length > 1 ? `Añadir los ${portions.length}` : 'Añadir' }}</SubmitButton>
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

<style scoped>
/* Cada paso entra con suavidad mientras la ventana cambia de tamaño. */
@media (prefers-reduced-motion: no-preference) {
  .step {
    animation: step 380ms ease-out;
  }
}
@keyframes step {
  from {
    opacity: 0;
    filter: blur(6px);
    transform: translateY(8px);
  }
}
</style>
