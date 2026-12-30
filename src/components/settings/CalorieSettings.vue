<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import FormError from '../FormError.vue'
import SubmitButton from '../SubmitButton.vue'
import SettingsGroup from './SettingsGroup.vue'
import { estimateCalories } from '@/lib/calories'
import { formatNumber, parseCalories } from '@/lib/meals'
import { macroGoals, type Macros } from '@/lib/nutrition'
import { restoreAnswers } from '@/lib/quiz'
import { useSave } from '@/lib/useSave'
import { useDiaryStore } from '@/stores/diary'

const emit = defineEmits<{ done: [] }>()

type Macro = keyof Macros
const rows: { id: Macro; label: string; color: string; kcal: number }[] = [
  { id: 'protein', label: 'Proteína', color: '#c9e265', kcal: 4 },
  { id: 'carbs', label: 'Hidratos', color: '#ffbf7a', kcal: 4 },
  { id: 'fat', label: 'Grasa', color: '#8fc4ff', kcal: 9 },
]
// De qué parte de las calorías no se baja con los botones: ninguno se puede quedar casi a cero.
const lowest: Macros = { protein: 0.1, carbs: 0.1, fat: 0.15 }

const diary = useDiaryStore()
const { busy, error, save } = useSave()
const text = ref(diary.goal ? String(diary.goal) : '')
const textError = ref('')
const calories = computed(() => parseCalories(text.value, 1))

// Si no los has tocado, los macros los reparte la app. Si los tocas, guardamos tu proteína y qué parte es grasa:
// así, al cambiar las calorías, la grasa sube o baja con ellas.
const protein = ref(diary.proteinGoal)
const fatShare = ref(diary.fatGoal && diary.goal ? (diary.fatGoal * 9) / diary.goal : null)

const macros = computed<Macros | null>(() => {
  const total = calories.value
  if (!total) return null
  const wanted = protein.value ?? Math.max(1, Math.round((total * 0.2) / 4))
  if (fatShare.value === null) return macroGoals(total, wanted)
  const most = Math.max(1, Math.min(wanted, Math.floor((total * 0.5) / 4)))
  return macroGoals(total, most, Math.max(1, Math.round((total * fatShare.value) / 9)))
})
const share = (id: Macro) => (macros.value![id] * rows.find((row) => row.id === id)!.kcal) / calories.value!

// Cómo quedaría el reparto al pulsar − o +. Los hidratos compensan a los otros dos, y la grasa a los hidratos.
function after(id: Macro, direction: number): Macros | null {
  const total = calories.value!
  const next = { ...macros.value! }
  next[id] += direction * 5
  if (id === 'carbs') next.fat = Math.round((total - next.protein * 4 - next.carbs * 4) / 9)
  next.carbs = Math.round((total - next.protein * 4 - next.fat * 9) / 4)
  const tooLow = rows.some((row) => next[row.id] < macros.value![row.id] && (next[row.id] * row.kcal) / total < lowest[row.id])
  return tooLow || (id === 'protein' && direction > 0 && (next.protein * 4) / total > 0.45) ? null : next
}
function nudge(id: Macro, direction: number) {
  const next = after(id, direction)
  if (!next) return
  protein.value = next.protein
  fatShare.value = (next.fat * 9) / calories.value!
}
function move(by: number) {
  textError.value = ''
  text.value = String(Math.max(50, Math.min(6000, (calories.value ?? 2000) + by)))
}

const estimate = computed(() => (diary.quiz ? estimateCalories(restoreAnswers(diary.quiz.answers), diary.quiz.skipped ?? []) : null))
const proposal = computed(() => (estimate.value?.status === 'ready' ? estimate.value : null))
const isProposal = computed(() => calories.value === proposal.value?.goal && protein.value === proposal.value?.protein && fatShare.value === null)
function restore() {
  textError.value = ''
  text.value = String(proposal.value!.goal)
  protein.value = proposal.value!.protein
  fatShare.value = null
}

function submit() {
  textError.value = text.value.trim() && !calories.value ? 'Escribe un número entero de kcal.' : ''
  if (textError.value) return
  save(async () => {
    const own = fatShare.value !== null
    if (!macros.value) await diary.saveGoals(null, protein.value, null)
    else await diary.saveGoals(calories.value, own ? macros.value.protein : (protein.value ?? macros.value.protein), own ? macros.value.fat : null)
    emit('done')
  })
}
</script>

<template>
  <form class="space-y-4" novalidate @submit.prevent="submit">
    <FormError :message="error" />
    <div class="text-center">
      <label for="daily-goal" class="text-sm text-mist">Tu objetivo diario</label>
      <div class="mt-1 flex items-center gap-2">
        <button type="button" class="glass-button adjust size-12 text-2xl" aria-label="Bajar 50 kcal" @click="move(-50)">−</button>
        <input
          id="daily-goal" v-model="text" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="Sin poner" :aria-invalid="!!textError"
          @input="textError = ''"
          class="h-14 w-full min-w-0 rounded-3xl bg-transparent text-center text-[2.9rem] leading-none font-bold tracking-tight tabular-nums transition-colors placeholder:text-2xl placeholder:text-mist/70 hover:bg-white/5 focus:bg-black/20 focus:outline-2 focus:outline-lime"
        />
        <button type="button" class="glass-button adjust size-12 text-2xl" aria-label="Subir 50 kcal" @click="move(50)">+</button>
      </div>
      <p class="mt-1 text-sm" :class="textError ? 'text-coral' : 'text-mist'">{{ textError || 'kcal' }}</p>
    </div>

    <template v-if="macros">
      <div class="flex gap-0.75" aria-hidden="true">
        <span v-for="{ id, color } in rows" :key="id" class="share h-2 rounded-full" :style="{ flexGrow: share(id), backgroundColor: color }" />
      </div>
      <SettingsGroup note="Si cambias uno, los hidratos o la grasa se ajustan para que las calorías cuadren.">
        <div v-for="{ id, label, color } in rows" :key="id" class="flex min-h-13 items-center gap-2 px-4">
          <span class="size-2.25 shrink-0 rounded-full" :style="{ backgroundColor: color }" />
          <span class="min-w-0 flex-1 truncate font-medium">{{ label }}</span>
          <button type="button" class="glass-button adjust size-10 text-xl" :aria-label="`Menos ${label.toLowerCase()}`" :disabled="!after(id, -1)" @click="nudge(id, -1)">−</button>
          <span class="w-14 text-center font-bold tabular-nums" aria-live="polite">{{ macros[id] }} g</span>
          <button type="button" class="glass-button adjust size-10 text-xl" :aria-label="`Más ${label.toLowerCase()}`" :disabled="!after(id, 1)" @click="nudge(id, 1)">+</button>
        </div>
      </SettingsGroup>
    </template>

    <p v-if="proposal && calories && calories < proposal.minimum" class="px-4 text-sm text-pretty text-coral" role="status">
      Es menos de lo mínimo que proponemos para ti ({{ formatNumber(proposal.minimum) }} kcal). Comer tan poco puede no sentarte bien: consúltalo antes con un profesional.
    </p>

    <SettingsGroup v-if="proposal" title="Según el cuestionario">
      <p class="flex min-h-12 items-center justify-between gap-3 px-4">Lo que te propone <span class="text-mist tabular-nums">{{ formatNumber(proposal.goal) }} kcal</span></p>
      <p class="flex min-h-12 items-center justify-between gap-3 px-4">Lo que gastas al día <span class="text-mist tabular-nums">{{ formatNumber(proposal.spent) }} kcal</span></p>
    </SettingsGroup>
    <RouterLink v-else-if="estimate?.status !== 'minor'" :to="{ name: 'quiz' }" class="glass-button grid h-12 place-items-center rounded-full font-semibold">Calcularlo con el cuestionario</RouterLink>

    <button v-if="proposal" type="button" :disabled="isProposal" class="glass-button h-12 w-full rounded-full font-semibold disabled:opacity-45" @click="restore">Volver a lo propuesto</button>
    <SubmitButton :loading="busy">Guardar</SubmitButton>
  </form>
</template>

<style scoped>
.adjust {
  display: grid;
  flex: none;
  place-items: center;
  border-radius: 50%;
  color: var(--color-lime);
  line-height: 1;
}
.adjust:disabled {
  opacity: 0.3;
}
.share {
  flex-basis: 0;
}
@media (prefers-reduced-motion: no-preference) {
  .share {
    transition: flex-grow 420ms var(--spring);
  }
}
</style>
