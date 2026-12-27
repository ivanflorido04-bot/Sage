<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { defaultChecklist, supplementMeal, tasksFor, type Task } from '@/lib/checklist'
import { today } from '@/lib/dates'
import type { Meal } from '@/lib/meals'
import { useDiaryStore } from '@/stores/diary'
import { useFoodsStore } from '@/stores/foods'

const emit = defineEmits<{ add: [type: string]; edit: [meal: Meal]; customize: [] }>()

const diary = useDiaryStore()
const foods = useFoodsStore()

// Lo que se está guardando: se ve marcado (o sin marcar) al momento, sin esperar a la respuesta.
const saving = reactive(new Map<string, boolean>())
const failed = ref(false)

const tasks = computed(() =>
  tasksFor(diary.checklist ?? defaultChecklist, diary.dayMeals, foods.byName).map((task) => ({
    ...task,
    done: saving.get(`${diary.selectedDay} ${task.id}`) ?? task.meals.length > 0,
  })),
)
const done = computed(() => tasks.value.filter((task) => task.done).length)
const complete = computed(() => tasks.value.length > 0 && done.value === tasks.value.length)

watch(() => diary.selectedDay, () => (failed.value = false))

async function toggle({ id, food, meals }: Task) {
  if (!food) return emit('add', id)
  const key = `${diary.selectedDay} ${id}`
  if (saving.has(key) || diary.loading) return

  const usual = supplementMeal(food, diary.selectedDay)
  const [meal] = meals
  // Si cambiaste la cantidad o lo has tomado varias veces, no lo borramos por ti: te lo enseñamos.
  if (meal && (meals.length > 1 || meal.grams !== usual.grams)) return emit('edit', meals.at(-1)!)

  failed.value = false
  saving.set(key, !meal)
  try {
    if (meal) await diary.deleteMeal(meal.id)
    else await diary.addMeal(usual)
  } catch {
    failed.value = true
  } finally {
    saving.delete(key)
  }
}
</script>

<template>
  <section class="rounded-[1.75rem] border border-white/15 bg-linear-to-b from-white/8 to-white/4 px-4 pt-2.5 pb-4" aria-label="Checklist del día">
    <header class="mb-1.5 flex items-center justify-between gap-3">
      <h2 class="font-bold">
        {{ diary.selectedDay === today() ? 'Hoy' : 'Este día' }}
        <span v-if="tasks.length" class="ml-1 font-normal tabular-nums transition-colors duration-300" :class="complete ? 'text-lime' : 'text-mist'" role="status">
          {{ complete ? 'Todo hecho' : `${done} de ${tasks.length}` }}
        </span>
      </h2>
      <button
        type="button" aria-label="Editar checklist" :disabled="!diary.profileReady"
        class="-mr-2 h-10 rounded-full px-3 text-sm font-semibold text-lime transition-colors hover:bg-white/8 disabled:opacity-50"
        @click="$emit('customize')"
      >
        Editar
      </button>
    </header>

    <TransitionGroup name="task" tag="ul" class="relative flex flex-wrap gap-1.5 md:gap-2">
      <li v-for="task in tasks" :key="task.id" class="max-w-full">
        <button
          type="button" class="task glass-button flex h-10 max-w-full items-center gap-1.5 rounded-full pr-3 pl-2 text-sm font-semibold" :class="{ done: task.done }"
          :aria-label="task.food ? task.label : `${task.label}: ${task.done ? 'hecho, añadir más' : 'sin apuntar, añadir'}`"
          :aria-pressed="task.food ? task.done : undefined"
          @click="toggle(task)"
        >
          <svg viewBox="0 0 24 24" class="size-5.5 shrink-0" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle class="ring" cx="12" cy="12" r="9.5" stroke-width="1.8" />
            <circle class="fill" cx="12" cy="12" r="10.4" />
            <path class="tick" d="m7.6 12.4 3 3 5.8-6.2" pathLength="1" stroke-width="2.3" />
          </svg>
          <span class="truncate">{{ task.label }}</span>
        </button>
      </li>
    </TransitionGroup>
    <p v-if="!tasks.length" class="text-sm text-mist">Pulsa «Editar» y elige qué quieres seguir cada día.</p>
    <p v-if="failed" class="mt-3 text-sm text-coral" role="alert">No se ha podido guardar. Comprueba tu conexión y prueba otra vez.</p>
  </section>
</template>

<style scoped>
.task {
  --grow: 1.05;
}
.task.done {
  --tint: rgb(201 226 101 / 0.14);
}
.ring {
  stroke: rgb(255 255 255 / 0.45);
}
.fill {
  fill: var(--color-lime);
  opacity: 0;
  scale: 0.3;
  transform-origin: 12px 12px;
}
.tick {
  stroke: var(--color-ink);
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
  opacity: 0;
}
.done .fill {
  opacity: 1;
  scale: 1;
}
.done .tick {
  stroke-dashoffset: 0;
  opacity: 1;
}

@media (prefers-reduced-motion: no-preference) {
  /* El círculo se llena con un muelle y luego se dibuja la marca. */
  .fill {
    transition:
      scale 480ms var(--spring-pop),
      opacity 160ms ease-out;
  }
  .tick {
    transition:
      stroke-dashoffset 160ms ease-in,
      opacity 160ms;
  }
  .done .tick {
    transition:
      stroke-dashoffset 260ms 130ms ease-out,
      opacity 1ms 130ms;
  }

  /* Al editar la lista, lo que entra y sale se funde y lo demás se recoloca. */
  .task-enter-active,
  .task-leave-active,
  .task-move {
    transition:
      opacity 260ms ease-out,
      transform 460ms cubic-bezier(0.32, 0.72, 0, 1);
  }
  .task-enter-from,
  .task-leave-to {
    opacity: 0;
    transform: scale(0.8);
  }
  .task-leave-active {
    position: absolute;
  }
}
</style>
