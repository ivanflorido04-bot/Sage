<script setup lang="ts">
import { computed, nextTick, reactive, ref, useTemplateRef, watch } from 'vue'
import BaseInput from './BaseInput.vue'
import BaseSheet from './BaseSheet.vue'
import DishForm from './DishForm.vue'
import FavoriteButton from './FavoriteButton.vue'
import FoodForm from './FoodForm.vue'
import FoodPortion from './FoodPortion.vue'
import FoodSearch from './FoodSearch.vue'
import FormError from './FormError.vue'
import GlassTabs from './GlassTabs.vue'
import PencilIcon from './PencilIcon.vue'
import PhotoMeal from './PhotoMeal.vue'
import SubmitButton from './SubmitButton.vue'
import VoiceMeal from './VoiceMeal.vue'
import { mealTypes, parseCalories, type Meal } from '@/lib/meals'
import { foodFromMeal, portion, portionsFromMeals, portionsOf, type FoodItem, type Portion } from '@/lib/nutrition'
import { useDictation } from '@/lib/useDictation'
import { useDiaryStore } from '@/stores/diary'
import { useFoodsStore } from '@/stores/foods'

// Si llega una comida, la editamos. Si no, creamos una del tipo indicado.
// Con `base`, creamos un plato con esas comidas ya apuntadas.
const props = defineProps<{ meal: Meal | null; type: string; base: Meal[] }>()
const open = defineModel<boolean>({ required: true })

// La ventana va por pasos: buscar → cantidad, con desvíos para decirlo por voz, hacer una foto, crear un alimento o escribir solo las calorías.
// Desde la cantidad, la voz o la foto también se puede cambiar un alimento por otro. Los platos buscan así sus ingredientes.
type Step = 'search' | 'swap' | 'portion' | 'voice' | 'photo' | 'create' | 'dish' | 'manual'

const diary = useDiaryStore()
const foods = useFoodsStore()
const sheet = useTemplateRef('sheet')
const dishForm = useTemplateRef('dishForm')
const step = ref<Step>('search')
const food = ref<FoodItem | null>(null)
const grams = ref<number | null>(null)
const portions = ref<Portion[]>([]) // lo que ha entendido por la voz o la foto, o los ingredientes de un plato
const dictation = useDictation()
const editingFood = ref(false)
const editingDish = ref(false)
// Lo que estamos cambiando por otro alimento, y el paso al que hay que volver. Sin `item`, es el de la cantidad o un ingrediente nuevo.
const swapping = ref<{ from: Step; item?: Portion } | null>(null)
// Mientras eliges el otro, el paso anterior sigue ahí escondido: así no se pierden la foto ni las cantidades.
const formStep = computed(() => swapping.value?.from ?? step.value)
// Si guardas como plato lo de la foto o la voz, esa pantalla también espera escondida, por si vuelves.
const origin = ref<Step | null>(null)
const mainStep = computed(() => origin.value ?? formStep.value)
const opening = ref(0) // cada vez que se abre, el plato empieza de cero
const form = reactive({ name: '', calories: '', type: '' })
// La voz y la foto proponen varios alimentos de una vez.
const several = computed(() => mainStep.value === 'voice' || mainStep.value === 'photo')
const errors = reactive({ name: '', calories: '', grams: '' })
const formError = ref('')
const busy = ref<'save' | 'delete' | null>(null)
const confirmDelete = ref(false)

const title = computed(() => {
  if (step.value === 'create') return editingFood.value ? 'Editar alimento' : 'Crear alimento'
  if (step.value === 'dish') return editingDish.value ? 'Editar plato' : 'Crear plato'
  if (step.value === 'swap') return swapping.value?.from === 'dish' && !swapping.value.item ? 'Añadir ingrediente' : 'Cambiar alimento'
  if (step.value === 'voice') return 'Por voz'
  if (step.value === 'photo') return 'Tu plato'
  if (step.value === 'portion') return food.value!.name
  return props.meal ? 'Editar comida' : 'Añadir comida'
})
// Al editar una comida o partir de varias, lo primero que se ve ya es el final: no hay a dónde volver.
const canGoBack = computed(() => step.value !== 'search' && (!(props.meal || props.base.length) || step.value === 'create' || step.value === 'swap'))

// Cada vez que se abre, ponemos los datos de partida.
watch(open, (value) => {
  dictation.stop()
  if (!value) return
  swapping.value = origin.value = null
  opening.value++
  const { meal, base } = props
  food.value = meal && foodFromMeal(meal, foods.byName(meal.name))
  grams.value = meal?.grams ?? null
  step.value = !meal ? 'search' : food.value ? 'portion' : 'manual'
  form.name = meal?.name ?? ''
  form.calories = meal ? String(meal.calories) : ''
  form.type = meal?.meal_type ?? props.type
  if (base.length) {
    step.value = 'dish'
    form.name = props.type === 'snack' ? 'Mis snacks' : `Mi ${place.value.toLowerCase()}`
    editingDish.value = false
    portions.value = portionsFromMeals(base, foods.byName)
  }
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
  if (swapping.value) return swap(item)
  go('portion', () => {
    origin.value = null
    food.value = item
    // Si es favorito, con la cantidad que guardaste.
    grams.value = diary.favorites.find(({ name }) => name === item.name)?.grams ?? item.servingGrams
  })
}

const openSwap = (item?: Portion) => go('swap', () => (swapping.value = { from: step.value, item }))
const similar = computed(() => swapping.value?.item?.options?.filter((option) => option.food.id !== swapping.value?.item?.food.id))

function swap(next: FoodItem) {
  const { from, item } = swapping.value!
  if (from === 'dish' && !item) return addIngredient(next)
  const before = item?.food ?? food.value!
  const amount = item?.grams ?? grams.value
  // Los gramos se quedan como estaban. Pero si era una ración justa del otro, ponemos una ración de este.
  const usual = (which: FoodItem) => item?.options?.find((option) => option.food.id === which.id)?.grams ?? foods.byName(which.name)?.servingGrams
  const adjusted = amount && amount !== usual(before) ? amount : usual(next) ?? next.servingGrams
  go(from, () => {
    if (item) Object.assign(item, { food: next, grams: adjusted, estimated: false })
    else {
      food.value = next
      grams.value = adjusted
    }
    swapping.value = null
  })
}

async function addIngredient(food: FoodItem) {
  await go('dish', () => {
    const id = Math.max(0, ...portions.value.map((other) => other.id)) + 1
    portions.value = [...portions.value, { id, food, grams: food.servingGrams, estimated: false }]
    swapping.value = null
  })
  dishForm.value?.showAdd()
}

// El momento del día en el que se apuntan los favoritos.
const place = computed(() => mealTypes.find(({ id }) => id === form.type)?.label ?? '')
async function addNow(item: FoodItem, amount: number) {
  await diary.addMeal({ meal_type: form.type, eaten_on: diary.selectedDay, name: item.name, grams: amount, unit: item.unit, ...portion(item, amount) })
  foods.remember(item.name)
}

const openPhoto = () => go('photo', () => (portions.value = []))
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
const createDish = (name: string) => go('dish', () => {
  form.name = name
  editingDish.value = false
  portions.value = []
})
// La misma lista que ha salido de la foto o la voz pasa a ser la de ingredientes.
const saveAsDish = () => go('dish', () => {
  origin.value = step.value
  form.name = ''
  editingDish.value = false
})
// Lo que viene del diario ya está apuntado: con guardar el plato basta.
const dishSaved = (dish: FoodItem) => (props.base.length ? (open.value = false) : pick(dish))
const dishNote = computed(() => {
  if (editingDish.value) return 'Lo que ya has apuntado otros días no cambia.'
  if (!props.base.length) return undefined
  const some = props.base.some((meal) => !foodFromMeal(meal))
  return `Lo que ya has apuntado se queda como está.${some ? ' Lo que apuntaste solo con calorías no entra en el plato.' : ''}`
})
function editFood() {
  const recipe = food.value?.recipe
  if (!recipe) return go('create', () => (editingFood.value = true))
  go('dish', () => {
    editingDish.value = true
    portions.value = portionsOf(recipe)
  })
}
function back() {
  if (step.value === 'create' && swapping.value) return go('swap')
  if (step.value === 'swap') return go(swapping.value!.from, () => (swapping.value = null))
  if (step.value === 'dish' && origin.value) return go(origin.value, () => (origin.value = null))
  if (step.value === 'create' ? editingFood.value : step.value === 'dish' && editingDish.value) return go('portion')
  return go('search')
}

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
    <FoodSearch v-if="step === 'search' || step === 'swap'" :key="step" class="step" :swapping="step === 'swap'" :similar="similar" :place="place" :add-now="addNow" @pick="pick" @create="create" @dish="createDish" @photo="openPhoto" @voice="openVoice" @manual="(name) => go('manual', () => (form.name = name))" />
    <FoodForm v-else-if="step === 'create'" class="step" :food="editingFood ? food : null" :name="form.name" @saved="pick" @removed="go('search')" />

    <DishForm v-if="formStep === 'dish'" v-show="step === 'dish'" ref="dishForm" :key="opening" v-model="portions" class="step" :dish="editingDish ? food : null" :name="form.name" :note="dishNote" :resize="resize" @saved="dishSaved" @removed="go('search')" @add="openSwap()" @swap="openSwap" />

    <form v-if="!['search', 'create', 'dish'].includes(mainStep)" v-show="mainStep === step" :key="mainStep" class="step space-y-5" novalidate @submit.prevent="submit">
      <FormError :message="formError" />
      <template v-if="mainStep === 'portion'">
        <FoodPortion :key="food!.id" v-model="grams" :food="food!" :error="errors.grams" />
        <FavoriteButton v-if="foods.byName(food!.name)" class="-mt-1" :food="food!" :grams="grams" />
        <button v-if="meal" type="button" class="glass-button flex h-12 w-full items-center justify-center gap-2 rounded-full font-semibold" @click="openSwap()">
          <PencilIcon class="size-5 text-lime" />
          Cambiar por otro alimento
        </button>
        <button v-if="food!.mine && !meal" type="button" class="-mt-2 flex h-10 w-full items-center justify-center gap-2 font-semibold text-lime" @click="editFood">
          <PencilIcon class="size-4" />
          {{ food!.recipe ? 'Editar este plato' : 'Editar este alimento' }}
        </button>
      </template>
      <PhotoMeal v-else-if="mainStep === 'photo'" v-model="portions" :resize="resize" @swap="openSwap" @search="go('search')" />
      <VoiceMeal v-else-if="mainStep === 'voice'" v-model="portions" :dictation="dictation" :resize="resize" @swap="openSwap" @search="go('search')" />
      <template v-else>
        <BaseInput v-model="form.name" label="¿Qué has comido?" autocomplete="off" autofocus :error="errors.name" />
        <BaseInput v-model="form.calories" label="Calorías (kcal)" autocomplete="off" inputmode="numeric" :error="errors.calories" />
      </template>

      <fieldset v-if="!several || portions.length">
        <legend class="mb-1.5 text-sm font-semibold">Momento del día</legend>
        <GlassTabs v-model="form.type" label="Momento del día" :options="mealTypes" />
      </fieldset>

      <SubmitButton v-if="!several || portions.length" :loading="busy === 'save'">{{ meal ? 'Guardar cambios' : several && portions.length > 1 ? `Añadir los ${portions.length}` : 'Añadir' }}</SubmitButton>
      <button v-if="several && portions.length > 1" type="button" class="glass-button h-12 w-full rounded-full font-semibold" @click="saveAsDish">Guardar como plato</button>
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
