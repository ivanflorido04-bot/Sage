<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'
import CalorieCard from '@/components/CalorieCard.vue'
import MealList from '@/components/MealList.vue'
import MealSheet from '@/components/MealSheet.vue'
import ProfileSheet from '@/components/ProfileSheet.vue'
import WeekStrip from '@/components/WeekStrip.vue'
import { longDate, today } from '@/lib/dates'
import { mealTypeForNow, type Meal } from '@/lib/meals'
import { useAuthStore } from '@/stores/auth'
import { useDiaryStore } from '@/stores/diary'

const auth = useAuthStore()
const diary = useDiaryStore()
const router = useRouter()

const mealOpen = ref(false)
const profileOpen = ref(false)
const editing = ref<Meal | null>(null)
const newType = ref('')

// El contenido se desliza hacia el lado del día que eliges.
const slide = ref('next')

function addMeal(type = mealTypeForNow()) {
  editing.value = null
  newType.value = type
  mealOpen.value = true
}

function editMeal(meal: Meal) {
  editing.value = meal
  mealOpen.value = true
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

onMounted(diary.start)
</script>

<template>
  <div class="dashboard on-dark min-h-dvh bg-night text-white scheme-dark">
    <div class="mx-auto max-w-260 px-5 pt-4 pb-28 md:px-8 md:pt-7 md:pb-12">
      <header class="flex items-center justify-between">
        <AppLogo class="auth-logo text-lime" />
        <button
          type="button" aria-label="Tu perfil"
          class="grid size-10 place-items-center rounded-full bg-white/10 font-semibold uppercase transition-[background-color,transform] hover:bg-white/20 active:scale-90"
          @click="profileOpen = true"
        >
          {{ diary.name.charAt(0) || '?' }}
        </button>
      </header>

      <main>
        <div class="rise mt-6 mb-4 md:mt-9 md:mb-7 md:flex md:items-end md:justify-between md:gap-6">
          <div class="mb-4 md:mb-0">
            <h1 class="text-[1.625rem] font-bold tracking-tight break-words md:text-3xl">Hola{{ diary.name ? `, ${diary.name}` : '' }}</h1>
            <p class="flex h-7 items-center gap-2 text-mist">
              {{ longDate(diary.selectedDay) }}
              <button
                v-if="diary.selectedDay !== today()" type="button"
                class="rounded-full bg-white/10 px-3 py-0.5 text-sm font-semibold text-lime hover:bg-white/20"
                @click="diary.selectDay(today())"
              >
                Hoy
              </button>
            </p>
          </div>
          <WeekStrip />
        </div>

        <p v-if="diary.failed" role="alert" class="mb-4 flex items-center justify-between gap-4 rounded-2xl bg-[#fdebe7] px-4 py-3 text-sm text-tomato">
          No se han podido cargar tus datos. Comprueba tu conexión.
          <button type="button" class="font-semibold underline" @click="diary.load">Reintentar</button>
        </p>

        <div class="grid gap-5 md:grid-cols-[20rem_1fr] md:items-start md:gap-7 lg:grid-cols-[22.5rem_1fr]">
          <CalorieCard class="rise" style="--i: 1" @add="addMeal()" @edit-goal="profileOpen = true" />
          <div class="rise min-w-0 overflow-x-clip" style="--i: 2">
            <Transition :name="slide" mode="out-in">
              <MealList :key="diary.selectedDay" @add="addMeal" @edit="editMeal" />
            </Transition>
          </div>
        </div>
      </main>
    </div>

    <!-- En móvil, siempre a mano del pulgar -->
    <div class="fixed inset-x-0 bottom-0 bg-linear-to-t from-night from-60% to-transparent px-5 pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))] md:hidden">
      <button
        type="button" class="h-13 w-full rounded-full bg-lime font-semibold text-ink transition-transform active:scale-[0.98]"
        @click="addMeal()"
      >
        Añadir comida
      </button>
    </div>

    <MealSheet v-model="mealOpen" :meal="editing" :type="newType" />
    <ProfileSheet v-model="profileOpen" />
  </div>
</template>

<style scoped>
.dashboard {
  background-image: radial-gradient(60rem 26rem at 50% -8rem, rgb(47 145 96 / 0.45), transparent);
  background-repeat: no-repeat;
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
