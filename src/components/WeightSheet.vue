<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import BaseSheet from './BaseSheet.vue'
import FormError from './FormError.vue'
import GlassTabs from './GlassTabs.vue'
import PencilIcon from './PencilIcon.vue'
import SubmitButton from './SubmitButton.vue'
import WeightChart from './WeightChart.vue'
import RulerInput from './quiz/RulerInput.vue'
import WeightGoalForm from './settings/WeightGoalForm.vue'
import { addDays, dayAndMonth, today } from '@/lib/dates'
import { formatNumber } from '@/lib/meals'
import { formatDecimal } from '@/lib/nutrition'
import { restoreAnswers } from '@/lib/quiz'
import { canHaveGoal, changeText, MAX_KG, MIN_KG, newGoals } from '@/lib/weight'
import { useDiaryStore } from '@/stores/diary'
import { useWeightStore } from '@/stores/weight'

const open = defineModel<boolean>({ required: true })

// El gráfico, y desde ahí: apuntar un peso o poner la meta.
type Step = 'chart' | 'add' | 'goal'
const ranges = [{ id: '30', label: '1 mes' }, { id: '91', label: '3 meses' }, { id: '365', label: '1 año' }]
const dayTabs = [{ id: 'today', label: 'Hoy' }, { id: 'yesterday', label: 'Ayer' }, { id: 'other', label: 'Otro día' }]

const diary = useDiaryStore()
const weight = useWeightStore()
const sheet = useTemplateRef('sheet')
const step = ref<Step>('chart')
const range = ref('91')
const marked = ref<string | null>(null) // el día elegido en el gráfico
const when = ref('today')
const other = ref('')
const kg = ref(70)
const busy = ref<'save' | 'delete' | null>(null)
const confirmDelete = ref(false)
const formError = ref('')

const answers = computed(() => (diary.quiz ? restoreAnswers(diary.quiz.answers) : null))
const title = computed(() => (step.value === 'chart' ? 'Peso' : step.value === 'goal' ? 'Tu meta' : 'Apuntar peso'))
const day = computed(() => (when.value === 'today' ? today() : when.value === 'yesterday' ? addDays(today(), -1) : other.value))
const known = computed(() => weight.on(day.value)) // lo que ya tenías ese día
const shown = computed(() => weight.points.find((point) => point.day === marked.value) ?? weight.latest)
// Lo último que pesaste antes del día que apuntas. Si no hay nada, lo que dijiste en el cuestionario.
const previous = computed(() => weight.points.filter((point) => point.day < day.value).at(-1))
const usual = () => known.value?.kg ?? previous.value?.kg ?? weight.points[0]?.kg ?? answers.value?.weight ?? 70

watch(open, (value) => {
  if (!value) return
  marked.value = null
  clear()
  if (weight.latest) step.value = 'chart'
  else prepareAdd() // la primera vez, directo a apuntarlo
})
watch(day, () => {
  kg.value = usual()
  confirmDelete.value = false
})
watch(range, () => (marked.value = null))

function clear() {
  formError.value = ''
  confirmDelete.value = false
}
function go(next: Step, prepare?: () => void) {
  return sheet.value?.resize(async () => {
    clear()
    step.value = next
    prepare?.()
    await nextTick()
  })
}

function prepareAdd(on = today()) {
  step.value = 'add'
  other.value = on
  when.value = on === today() ? 'today' : on === addDays(today(), -1) ? 'yesterday' : 'other'
  kg.value = usual()
}
const openAdd = (on?: string) => go('add', () => prepareAdd(on))

async function run(action: 'save' | 'delete', task: () => Promise<void>, then: () => void = () => go('chart', () => (marked.value = null))) {
  if (busy.value) return
  busy.value = action
  formError.value = ''
  try {
    await task()
    then()
  } catch {
    formError.value = 'No se ha podido guardar. Comprueba tu conexión y prueba otra vez.'
  } finally {
    busy.value = null
  }
}

function submit() {
  if (!day.value || day.value > today()) {
    formError.value = 'Elige un día que ya haya pasado.'
    return
  }
  run('save', () => weight.save(day.value, kg.value))
}
function remove() {
  if (!confirmDelete.value) {
    confirmDelete.value = true
    return
  }
  run('delete', () => weight.remove(day.value), () => (weight.latest ? go('chart', () => (marked.value = null)) : (open.value = false)))
}

// Con dos kilos de diferencia respecto al cuestionario, proponemos ajustar las calorías.
const dismissed = ref(Number(localStorage.getItem('weight-tip')) || null) // el peso con el que dijiste «Ahora no»
const seeing = ref(false)
const tip = computed(() => {
  const now = weight.latest?.trend
  if (!now || weight.points.length < 2 || !answers.value || !diary.goal) return null
  if (Math.abs(now - answers.value.weight) < 2 || (dismissed.value && Math.abs(now - dismissed.value) < 2)) return null
  return newGoals(answers.value, diary.quiz!.skipped ?? [], diary.goal, now)
})
const change = (update: () => void) => sheet.value?.resize(async () => {
  update()
  await nextTick()
})
function later() {
  change(() => {
    dismissed.value = weight.latest!.trend
    localStorage.setItem('weight-tip', String(dismissed.value))
    seeing.value = false
  })
}
function adjust() {
  const { weight: newWeight, calories, protein } = tip.value!
  const saved = { answers: { ...answers.value!, weight: newWeight }, skipped: diary.quiz!.skipped ?? [] }
  run('save', () => diary.saveQuiz(saved, { calories, protein }), () => (seeing.value = false))
}
</script>

<template>
  <BaseSheet ref="sheet" v-model="open" :title="title" :back="step !== 'chart' && !!weight.latest" @back="go('chart')">
    <div v-if="step === 'chart' && weight.latest" class="step">
      <div class="flex items-end justify-between gap-3">
        <div class="min-w-0" aria-live="polite">
          <p class="text-[2.9rem] leading-none font-bold tracking-tight tabular-nums">{{ formatDecimal(shown!.kg) }}<small class="ml-1.5 text-base font-medium tracking-normal text-mist">kg</small></p>
          <p class="mt-2 text-mist">{{ marked ? dayAndMonth(marked) : changeText(weight.points) }}</p>
        </div>
        <button v-if="marked" type="button" class="glass-button flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold" @click="openAdd(marked)">
          <PencilIcon class="size-4 text-lime" />
          Corregir
        </button>
      </div>

      <GlassTabs v-model="range" class="mt-4 mb-3" label="Periodo" :options="ranges" />
      <WeightChart v-model="marked" :points="weight.points" :days="Number(range)" :goal="diary.weightGoal" />
      <div class="mt-1 flex min-h-10 flex-wrap items-center justify-between gap-x-4 text-[13px] text-mist">
        <span class="flex items-center gap-1.5"><i class="h-0.75 w-3 rounded-full bg-lime" />Tendencia</span>
        <span class="flex items-center gap-1.5"><i class="size-1.5 rounded-full bg-mist/60" />Cada día</span>
        <button v-if="canHaveGoal(diary.quiz)" type="button" class="-mx-2 flex h-10 items-center gap-1.5 rounded-full px-2 font-semibold transition-colors hover:bg-white/8" :class="diary.weightGoal ? 'text-[#ffbf7a]' : 'text-lime'" @click="go('goal')">
          {{ diary.weightGoal ? `Meta: ${formatDecimal(diary.weightGoal)} kg` : 'Poner una meta' }}
          <PencilIcon v-if="diary.weightGoal" class="size-3.5" />
        </button>
      </div>

      <div v-if="tip" class="mt-3 rounded-3xl bg-black/25 px-4 pt-3.5 pb-2 text-[15px]">
        <p class="text-pretty">Pesas unos {{ Math.abs(tip.difference) }} kg {{ tip.difference < 0 ? 'menos' : 'más' }} que en el cuestionario. ¿Ajusto tus calorías?</p>
        <p v-if="seeing" class="mt-2 font-bold tabular-nums">{{ formatNumber(diary.goal!) }} → {{ formatNumber(tip.calories) }} kcal al día</p>
        <div class="-mx-2 mt-1 flex gap-2">
          <button type="button" :disabled="busy !== null" class="h-10 rounded-full px-3 font-semibold text-lime transition-colors hover:bg-white/8" @click="seeing ? adjust() : change(() => (seeing = true))">
            {{ busy ? 'Guardando…' : seeing ? 'Cambiarlo' : 'Ver cambio' }}
          </button>
          <button type="button" class="h-10 rounded-full px-3 font-semibold text-mist transition-colors hover:bg-white/8" @click="later">Ahora no</button>
        </div>
      </div>
      <FormError class="mt-3" :message="formError" />
      <button type="button" class="glass-button glass-lime mt-4 h-13 w-full rounded-full font-semibold" @click="openAdd()">Apuntar peso</button>
    </div>

    <form v-else-if="step === 'add'" class="step space-y-5" novalidate @submit.prevent="submit">
      <div>
        <RulerInput :key="day" v-model="kg" label="Desliza la regla" unit="kg" :min="MIN_KG" :max="MAX_KG" :per="10" />
        <p class="mt-1 text-center text-sm text-mist">
          {{ known ? `Ese día apuntaste ${formatDecimal(known.kg)} kg` : previous ? `La última vez: ${formatDecimal(previous.kg)} kg, el ${dayAndMonth(previous.day)}` : 'Mejor siempre a la misma hora, por ejemplo al levantarte' }}
        </p>
      </div>
      <GlassTabs v-model="when" label="Día" :options="dayTabs" />
      <input
        v-if="when === 'other'" v-model="other" type="date" :max="today()" aria-label="Día en que te pesaste"
        class="block h-12 w-full min-w-0 appearance-none rounded-full border border-white/45 bg-white/8 px-5 text-base focus:outline-2 focus:outline-lime"
      />
      <FormError :message="formError" />
      <SubmitButton :loading="busy === 'save'">Guardar</SubmitButton>
      <button v-if="known" type="button" :disabled="busy !== null" class="-mt-2 h-11 w-full rounded-full font-semibold text-coral transition-colors hover:bg-white/8" @click="remove">
        {{ busy === 'delete' ? 'Borrando…' : confirmDelete ? 'Pulsa otra vez para borrarlo' : 'Borrar este peso' }}
      </button>
    </form>

    <WeightGoalForm v-else-if="step === 'goal'" class="step" @done="go('chart')" />
  </BaseSheet>
</template>

<style scoped>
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
