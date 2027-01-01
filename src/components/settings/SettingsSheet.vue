<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import BaseSheet from '../BaseSheet.vue'
import DishForm from '../DishForm.vue'
import FoodForm from '../FoodForm.vue'
import FoodSearch from '../FoodSearch.vue'
import AccountSettings from './AccountSettings.vue'
import CalorieSettings from './CalorieSettings.vue'
import ChecklistForm from './ChecklistForm.vue'
import ExportSettings from './ExportSettings.vue'
import FoodSettings from './FoodSettings.vue'
import LookSettings from './LookSettings.vue'
import MascotForm from './MascotForm.vue'
import PasswordSettings from './PasswordSettings.vue'
import PrivacySettings from './PrivacySettings.vue'
import ReminderSettings from './ReminderSettings.vue'
import SettingsList from './SettingsList.vue'
import WeightGoalForm from './WeightGoalForm.vue'
import { portionsOf, type FoodItem, type Portion } from '@/lib/nutrition'
import { settingsTitles, type SettingsPage } from '@/lib/settings'

// `start` es la pantalla con la que se abre: desde el panel se puede ir directo a la mascota o a la checklist.
const props = defineProps<{ start: SettingsPage }>()
const open = defineModel<boolean>({ required: true })

const sheet = useTemplateRef('sheet')
const pages = useTemplateRef('pages')
const dishForm = useTemplateRef('dishForm')
const trail = ref<SettingsPage[]>(['list']) // por dónde has pasado: la última es la que se ve
const page = computed(() => trail.value.at(-1)!)
const direction = ref<'push' | 'pop'>('push')
const opening = ref(0) // cada vez que se abre, todo empieza de cero
const scrolls: number[] = [] // por dónde ibas en cada pantalla, para volver al mismo sitio

watch(open, (value) => {
  if (!value) return
  opening.value++
  trail.value = [props.start]
})

async function move(next: SettingsPage[], prepare?: () => void) {
  const box = pages.value!.closest('.content')!
  const forward = next.length > trail.value.length
  if (forward) scrolls[trail.value.length] = box.scrollTop
  pages.value!.style.setProperty('--scrolled', `${-box.scrollTop}px`)
  await sheet.value?.resize(async () => {
    direction.value = forward ? 'push' : 'pop'
    prepare?.()
    trail.value = next
    await nextTick()
  })
  if (!forward) box.scrollTop = scrolls[next.length] ?? 0
}
const go = (next: SettingsPage, prepare?: () => void) => move([...trail.value, next], prepare)
const backTo = (target: SettingsPage) => move(trail.value.slice(0, trail.value.lastIndexOf(target) + 1))
// Al guardar volvemos a la pantalla anterior. Si era la primera, cerramos.
const back = () => (trail.value.length > 1 ? move(trail.value.slice(0, -1)) : (open.value = false))

// La pantalla que se va no recibe toques ni se queda con el cursor.
function leaving(element: Element) {
  ;(element as HTMLElement).inert = true
  element.querySelectorAll('[autofocus]').forEach((field) => field.removeAttribute('autofocus'))
}
const entering = (element: Element) => ((element as HTMLElement).inert = false)

const change = (update: () => void) => sheet.value?.resize(async () => {
  update()
  await nextTick()
})

// Tus platos y alimentos
const food = ref<FoodItem | null>(null)
const dish = ref<FoodItem | null>(null)
const portions = ref<Portion[]>([])
const visit = ref(0)
const swapping = ref<Portion | null>(null) // el ingrediente que cambias. Sin él, añades uno
const newName = ref('')

const openFood = (item: FoodItem | null, name = '') => go('food', () => {
  food.value = item
  newName.value = name
})
const openDish = (item: FoodItem | null) => go('dish', () => {
  visit.value++
  dish.value = item
  portions.value = item?.recipe ? portionsOf(item.recipe) : []
})
const openIngredient = (item: Portion | null) => go('ingredient', () => (swapping.value = item))

async function pickIngredient(next: FoodItem) {
  const item = swapping.value
  await backTo('dish')
  if (item) {
    // Los gramos se quedan como estaban, salvo que fueran una ración justa del otro.
    const grams = item.grams === item.food.servingGrams ? next.servingGrams : item.grams
    Object.assign(item, { food: next, grams, estimated: false })
    return
  }
  const id = Math.max(0, ...portions.value.map((other) => other.id)) + 1
  await change(() => (portions.value = [...portions.value, { id, food: next, grams: next.servingGrams, estimated: false }]))
  dishForm.value?.showAdd()
}
const foodSaved = (item: FoodItem) => (trail.value.includes('ingredient') ? pickIngredient(item) : back())

const title = computed(() => {
  if (page.value === 'food') return food.value ? 'Editar alimento' : 'Crear alimento'
  if (page.value === 'dish') return dish.value ? 'Editar plato' : 'Crear plato'
  if (page.value === 'ingredient') return swapping.value ? 'Cambiar alimento' : 'Añadir ingrediente'
  return settingsTitles[page.value]
})
</script>

<template>
  <BaseSheet ref="sheet" v-model="open" :title="title" :back="trail.length > 1" @back="back">
    <div ref="pages" class="pages relative -mx-6 px-6 md:-mx-8 md:px-8">
      <Transition :key="opening" :name="direction" @before-leave="leaving" @before-enter="entering">
        <!-- El plato espera guardado mientras buscas un ingrediente. -->
        <KeepAlive include="DishForm" :max="1">
          <SettingsList v-if="page === 'list'" @go="go" />
          <AccountSettings v-else-if="page === 'account'" @done="back" @password="go('password')" />
          <PasswordSettings v-else-if="page === 'password'" @done="back" />
          <CalorieSettings v-else-if="page === 'calories'" @done="back" />
          <WeightGoalForm v-else-if="page === 'weight'" @done="back" />
          <ChecklistForm v-else-if="page === 'checklist'" @done="back" />
          <ReminderSettings v-else-if="page === 'reminders'" />
          <FoodSettings v-else-if="page === 'foods'" @food="openFood" @dish="openDish" />
          <FoodForm v-else-if="page === 'food'" :food="food" :name="newName" @saved="foodSaved" @removed="back" />
          <DishForm
            v-else-if="page === 'dish'" ref="dishForm" :key="`dish-${visit}`" v-model="portions" :dish="dish" name="" :resize="change"
            :note="dish ? 'Lo que ya has apuntado otros días no cambia.' : undefined" @saved="backTo('foods')" @removed="backTo('foods')" @add="openIngredient(null)" @swap="openIngredient"
          />
          <FoodSearch v-else-if="page === 'ingredient'" swapping @pick="pickIngredient" @create="(name) => openFood(null, name)" />
          <MascotForm v-else-if="page === 'mascot'" @done="back" />
          <LookSettings v-else-if="page === 'look'" />
          <PrivacySettings v-else-if="page === 'privacy'" />
          <ExportSettings v-else />
        </KeepAlive>
      </Transition>
    </div>
  </BaseSheet>
</template>

<style scoped>
.pages {
  overflow-x: clip;
}
/* Como en iOS: lo nuevo entra desde la derecha y lo de antes se aparta. Al volver, al revés. */
@media (prefers-reduced-motion: no-preference) {
  .push-enter-active,
  .pop-enter-active {
    transition:
      transform 520ms var(--spring),
      opacity 260ms 50ms ease-out;
  }
  .push-leave-active,
  .pop-leave-active {
    position: absolute;
    top: var(--scrolled, 0);
    right: 1.5rem;
    left: 1.5rem;
    transition:
      transform 520ms var(--spring),
      opacity 170ms ease-out;
  }
  .push-enter-from,
  .pop-leave-to {
    opacity: 0;
    transform: translateX(60%);
  }
  .push-leave-to,
  .pop-enter-from {
    opacity: 0;
    transform: translateX(-28%);
  }
}
@media (prefers-reduced-motion: reduce) {
  .push-leave-active,
  .pop-leave-active {
    display: none;
  }
}
@media (min-width: 768px) {
  .push-leave-active,
  .pop-leave-active {
    right: 2rem;
    left: 2rem;
  }
}
</style>
