<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'
import CalorieCard from '@/components/CalorieCard.vue'
import DailyChecklist from '@/components/DailyChecklist.vue'
import MascotButton from '@/components/MascotButton.vue'
import MealList from '@/components/MealList.vue'
import MealSheet from '@/components/MealSheet.vue'
import SettingsSheet from '@/components/settings/SettingsSheet.vue'
import WeekStrip from '@/components/WeekStrip.vue'
import WeightCard from '@/components/WeightCard.vue'
import WeightSheet from '@/components/WeightSheet.vue'
import { longDate, today } from '@/lib/dates'
import { mealTypeForNow, mealTypes, type Meal } from '@/lib/meals'
import type { SettingsPage } from '@/lib/settings'
import { useAuthStore } from '@/stores/auth'
import { useDiaryStore } from '@/stores/diary'
import { useFoodsStore } from '@/stores/foods'
import { useRemindersStore } from '@/stores/reminders'
import { useWeightStore } from '@/stores/weight'

const auth = useAuthStore()
const diary = useDiaryStore()
const foods = useFoodsStore()
const weight = useWeightStore()
const reminders = useRemindersStore()
const route = useRoute()
const router = useRouter()

const mealOpen = ref(false)
const weightOpen = ref(false)
const settingsOpen = ref(false)
const settingsPage = ref<SettingsPage>('list')
const editing = ref<Meal | null>(null)
const newType = ref('')
const base = ref<Meal[]>([]) // lo apuntado que quieres guardar como plato

// El contenido se desliza hacia el lado del día que eliges.
const slide = ref('next')

function addMeal(type = mealTypeForNow()) {
  editing.value = null
  base.value = []
  newType.value = type
  mealOpen.value = true
}

function editMeal(meal: Meal) {
  editing.value = meal
  base.value = []
  mealOpen.value = true
}

function saveAsDish(type: string, meals: Meal[]) {
  editing.value = null
  newType.value = type
  base.value = meals
  mealOpen.value = true
}

function openSettings(page: SettingsPage) {
  settingsPage.value = page
  settingsOpen.value = true
}

watch(
  () => diary.selectedDay,
  (day, previous) => {
    slide.value = day > previous ? 'next' : 'previous'
  },
  { flush: 'sync' }, // antes de que Vue pinte el cambio
)

// Si se cierra la sesión, aquí o en otra pestaña, volvemos al login.
watch(
  () => auth.isLoggedIn,
  (loggedIn) => {
    if (!loggedIn) router.push({ name: 'login' })
  },
)

// Si abres la app sin haber hecho el cuestionario, empezamos por ahí.
watch(
  () => diary.profileReady,
  () => {
    if (diary.offersQuiz()) router.replace({ name: 'quiz' })
  },
)

onMounted(() => {
  diary.start()
  foods.load()
  weight.load()
  reminders.load()
  openFromReminder()
})

// Al tocar un aviso se abre /?apuntar=lunch: vamos directos a añadir esa comida.
function openFromReminder() {
  const type = mealTypes.find(({ id }) => id === route.query.apuntar)?.id
  if (!type) return
  router.replace({ name: 'home' }) // si recargas, no se vuelve a abrir
  if (mealOpen.value) return // no te quitamos lo que estabas apuntando
  settingsOpen.value = weightOpen.value = false
  if (diary.selectedDay !== today()) diary.selectDay(today())
  addMeal(type)
}
watch(() => route.query.apuntar, openFromReminder)
</script>

<template>
  <div class="dashboard on-dark min-h-dvh bg-night text-white scheme-dark">
    <div class="mx-auto max-w-260 px-5 pt-4 pb-28 md:px-8 md:pt-7 md:pb-12">
      <header class="flex items-center justify-between">
        <AppLogo class="auth-logo" />
        <button
          type="button" aria-label="Ajustes"
          class="grid size-10 place-items-center glass-button rounded-full font-semibold uppercase"
          @click="openSettings('list')"
        >
          {{ diary.name.charAt(0) || '?' }}
        </button>
      </header>

      <main>
        <div class="rise mt-6 mb-4 md:mt-9 md:mb-7 lg:flex lg:items-end lg:justify-between lg:gap-6">
          <div class="mb-3 flex min-w-0 items-end justify-between gap-3 lg:mb-0 lg:flex-row-reverse lg:gap-5">
            <div class="min-w-0 pb-1">
              <h1 class="text-[1.625rem] font-bold tracking-tight break-words md:text-3xl">Hola{{ diary.name ? `, ${diary.name}` : '' }}</h1>
              <p class="flex h-7 items-center gap-2 text-mist">
                {{ longDate(diary.selectedDay) }}
                <button
                  v-if="diary.selectedDay !== today()" type="button"
                  class="glass-button rounded-full px-3 py-0.5 text-sm font-semibold text-lime"
                  @click="diary.selectDay(today())"
                >
                  Hoy
                </button>
              </p>
            </div>
            <MascotButton @open="openSettings('mascot')" />
          </div>
          <WeekStrip />
        </div>

        <p v-if="diary.failed" role="alert" class="mb-4 flex items-center justify-between gap-4 rounded-2xl bg-[#fdebe7] px-4 py-3 text-sm text-tomato">
          No se han podido cargar tus datos. Comprueba tu conexión.
          <button type="button" class="font-semibold underline" @click="diary.load">Reintentar</button>
        </p>

        <div class="grid gap-5 md:grid-cols-[20rem_1fr] md:items-start md:gap-7 lg:grid-cols-[22.5rem_1fr]">
          <CalorieCard class="rise" style="--i: 1" @add="addMeal()" @edit-goal="openSettings('calories')" />
          <div class="rise min-w-0 overflow-x-clip" style="--i: 2">
            <DailyChecklist class="mb-4" @add="addMeal" @edit="editMeal" @customize="openSettings('checklist')" />
            <WeightCard class="mb-5 md:mb-7" @open="weightOpen = true" />
            <Transition :name="slide" mode="out-in">
              <MealList :key="diary.selectedDay" @add="addMeal" @edit="editMeal" @dish="saveAsDish" />
            </Transition>
          </div>
        </div>
      </main>
    </div>

    <!-- En móvil, siempre a mano del pulgar -->
    <div class="bar fixed inset-x-0 bottom-0 px-4 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden">
      <button
        v-glass type="button" aria-label="Añadir comida"
        class="glass glass-touch flex h-15 w-full items-center justify-between rounded-full pr-2 pl-6 text-left"
        @click="addMeal()"
      >
        ¿Qué has comido?
        <span class="glass-button glass-lime grid size-11 place-items-center rounded-full">
          <svg viewBox="0 0 16 16" class="size-4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M8 2v12M2 8h12" /></svg>
        </span>
      </button>
    </div>

    <MealSheet v-model="mealOpen" :meal="editing" :type="newType" :base="base" />
    <WeightSheet v-model="weightOpen" />
    <SettingsSheet v-model="settingsOpen" :start="settingsPage" />
  </div>
</template>

<style scoped>
.dashboard {
  background-image: radial-gradient(60rem 26rem at 50% -8rem, rgb(47 145 96 / 0.45), transparent);
  background-repeat: no-repeat;
}

/* Lo que pasa por debajo se oscurece un poco, para que la barra se lea siempre. */
.bar {
  background: linear-gradient(transparent, rgb(7 22 14 / 0.72));
  pointer-events: none;
}
.bar > button {
  pointer-events: auto;
  transition: scale 520ms var(--spring-pop);
}
.bar > button:active {
  scale: 1.025;
}

@media (prefers-reduced-motion: no-preference) {
  /* Entrada: cada bloque espera un poco más que el anterior. */
  .rise {
    animation: rise 650ms calc(var(--i, 0) * 90ms) cubic-bezier(0.22, 1, 0.36, 1) backwards;
  }

  /* Cambio de día */
  .next-leave-active,
  .previous-leave-active {
    transition: opacity 100ms ease-out;
  }
  .next-enter-active,
  .previous-enter-active {
    transition:
      opacity 260ms ease-out,
      transform 420ms cubic-bezier(0.32, 0.72, 0, 1);
  }
  .next-leave-to,
  .previous-leave-to,
  .next-enter-from,
  .previous-enter-from {
    opacity: 0;
  }
  .next-enter-from {
    transform: translateX(28px);
  }
  .previous-enter-from {
    transform: translateX(-28px);
  }
}

@keyframes rise {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}
</style>
