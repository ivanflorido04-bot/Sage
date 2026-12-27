<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import CalorieResult from '@/components/quiz/CalorieResult.vue'
import QuizPlate from '@/components/quiz/QuizPlate.vue'
import StepAbout from '@/components/quiz/StepAbout.vue'
import StepBody from '@/components/quiz/StepBody.vue'
import StepBudget from '@/components/quiz/StepBudget.vue'
import StepChoice from '@/components/quiz/StepChoice.vue'
import StepCooking from '@/components/quiz/StepCooking.vue'
import StepLikes from '@/components/quiz/StepLikes.vue'
import StepMeals from '@/components/quiz/StepMeals.vue'
import StepMovement from '@/components/quiz/StepMovement.vue'
import { estimateCalories } from '@/lib/calories'
import { preloadFoods } from '@/lib/foods'
import { isAnswered, questions, summary } from '@/lib/quiz'
import { macroGoals } from '@/lib/nutrition'
import { reducedMotion } from '@/lib/useSpring'
import { useDiaryStore } from '@/stores/diary'
import { useQuizStore } from '@/stores/quiz'

const quiz = useQuizStore()
const diary = useDiaryStore()
const router = useRouter()
const plate = useTemplateRef('plate')
const plateBox = useTemplateRef('plateBox')
const content = useTemplateRef('content')

// Si ya lo hiciste, vienes a cambiar algo.
const reviewing = diary.quiz !== null
quiz.start(diary.quiz)

const way = ref(1) // hacia dónde se mueven las pantallas
const big = computed(() => !quiz.question) // en la bienvenida y al final, el plato manda
const canContinue = computed(() => !quiz.question || isAnswered(quiz.question.id, quiz.answers))
const button = computed(() => {
  if (saving.value) return 'Guardando…'
  if (quiz.finished) return 'Guardar y entrar en mi diario'
  if (quiz.step < 0) return 'Empezar'
  return quiz.editing ? 'Guardar' : 'Continuar'
})

// El cálculo se rehace solo cuando cambia alguna respuesta. Después, tú lo puedes ajustar.
const estimate = computed(() => estimateCalories(quiz.answers, quiz.skipped))
const goal = ref<number | null>(null)
watch(estimate, (value) => (goal.value = value.status === 'ready' ? value.goal : null), { immediate: true })
// Al volver a abrirlo respetamos tu objetivo, aunque lo ajustaras a mano.
if (reviewing && diary.goal && estimate.value.status === 'ready') goal.value = Math.max(estimate.value.minimum, diary.goal)

const macros = computed(() => (goal.value && estimate.value.status === 'ready' ? macroGoals(goal.value, estimate.value.protein) : null))

const saving = ref(false)
const failed = ref(false)

async function finish() {
  if (saving.value) return
  saving.value = true
  failed.value = false
  const { status } = estimate.value
  // A un menor le quitamos el objetivo que tuviera. Si falta un dato, no tocamos nada.
  const goals = status === 'missing' ? undefined : { calories: goal.value, protein: status === 'minor' ? null : macros.value!.protein }
  try {
    await diary.saveQuiz({ answers: quiz.answers, skipped: quiz.skipped }, goals)
    router.push({ name: 'home' })
  } catch {
    failed.value = true
  } finally {
    saving.value = false
  }
}

// «Ahora no». Si falla al apuntarlo, entra igual: se lo volveremos a ofrecer otro día.
function later() {
  diary.saveQuiz().catch(() => {})
  router.push({ name: 'home' })
}

function complete() {
  const value = estimate.value
  if (value.status === 'missing') change(-1, () => quiz.edit(questions.findIndex(({ id }) => id === value.question)))
}

// Dónde has tocado por última vez: de ahí sale volando el ingrediente.
let touch: { x: number; y: number } | null = null
const rememberTouch = (event: PointerEvent) => (touch = { x: event.clientX, y: event.clientY })

let resize: Animation | undefined

// Todos los cambios de pantalla pasan por aquí.
async function change(direction: number, update: () => void) {
  way.value = direction
  const before = quiz.served
  const from = plateBox.value!.getBoundingClientRect()
  update()
  await nextTick()
  window.scrollTo(0, 0)

  // El plato ya está en su sitio nuevo. Lo devolvemos al anterior y lo soltamos:
  // así cambia de tamaño sin saltos, aunque pulses muy deprisa.
  resize?.cancel()
  const to = plateBox.value!.getBoundingClientRect()
  if (!reducedMotion() && Math.abs(from.width - to.width) + Math.abs(from.y - to.y) > 1) {
    const x = from.x + from.width / 2 - (to.x + to.width / 2)
    const y = from.y + from.height / 2 - (to.y + to.height / 2)
    resize = plateBox.value!.animate(
      [{ transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})` }, { transform: 'none' }],
      { duration: 760, easing: getComputedStyle(document.documentElement).getPropertyValue('--spring').trim() },
    )
  }

  if (quiz.served === before + 1) {
    plate.value?.fly(questions[before]!.food, touch ?? { x: window.innerWidth / 2, y: window.innerHeight - 60 })
    if (quiz.finished) plate.value?.celebrate()
  }
  content.value?.querySelector<HTMLElement>('.question:not(.question-leave-active) h1')?.focus({ preventScroll: true })
}

let advancing = 0
function next(skip = false) {
  clearTimeout(advancing)
  if (quiz.finished) finish()
  else change(1, () => quiz.next(skip))
}
function back() {
  clearTimeout(advancing)
  if (reviewing && quiz.finished) router.push({ name: 'home' })
  else change(-1, quiz.back)
}

// Al elegir una sola opción, dejamos ver la marca un instante y seguimos.
function advance(delay = 300) {
  const step = quiz.step
  clearTimeout(advancing)
  advancing = window.setTimeout(() => {
    if (quiz.step === step && canContinue.value) next()
  }, delay)
}

onMounted(preloadFoods)
</script>

<template>
  <div class="quiz on-dark bg-night text-white scheme-dark" :class="{ big, done: quiz.finished }" :style="{ '--way': way }" @pointerdown.capture="rememberTouch">
    <div class="frame">
      <header class="flex h-11 items-center justify-between text-mist">
        <button type="button" aria-label="Volver" class="glass-button grid size-11 place-items-center rounded-full" :class="{ gone: quiz.step < 0 }" @click="back">
          <svg viewBox="0 0 16 16" class="size-4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg>
        </button>
        <p v-if="quiz.question" class="text-[15px] tabular-nums">{{ quiz.step + 1 }} de {{ questions.length }}</p>
        <button type="button" class="press h-11 min-w-11 px-1.5 font-semibold" :class="{ gone: quiz.finished || quiz.question?.required }" @click="quiz.question ? next(true) : later()">
          {{ quiz.question ? 'Saltar' : 'Ahora no' }}
        </button>
      </header>

      <div ref="plateBox" class="plate">
        <QuizPlate ref="plate" :served="quiz.served" />
      </div>

      <main ref="content" class="relative min-w-0">
        <Transition name="question" :duration="{ enter: 1200, leave: 300 }">
          <div :key="quiz.step" class="question">
            <template v-if="quiz.question">
              <div class="item-title">
                <h1 tabindex="-1">{{ quiz.question.title }}</h1>
                <p class="hint">{{ quiz.question.hint(quiz.answers) }}</p>
              </div>
              <StepChoice v-if="quiz.question.id === 'goal'" v-model="quiz.answers.goal" :question="quiz.question" @picked="advance()" />
              <StepAbout v-else-if="quiz.question.id === 'about'" />
              <StepBody v-else-if="quiz.question.id === 'body'" />
              <StepMovement v-else-if="quiz.question.id === 'movement'" />
              <StepMeals v-else-if="quiz.question.id === 'meals'" :question="quiz.question" />
              <StepChoice v-else-if="quiz.question.id === 'diet'" v-model="quiz.answers.diet" columns :question="quiz.question" @picked="advance()" />
              <StepChoice v-else-if="quiz.question.id === 'avoid'" v-model="quiz.answers.avoid" columns multiple :question="quiz.question" />
              <StepLikes v-else-if="quiz.question.id === 'likes'" @picked="advance(0)" />
              <StepBudget v-else-if="quiz.question.id === 'budget'" />
              <StepCooking v-else-if="quiz.question.id === 'cooking'" />
              <StepChoice v-else v-model="quiz.answers.hard" columns multiple :question="quiz.question" />
            </template>

            <template v-else-if="quiz.finished">
              <div class="item-title">
                <h1 tabindex="-1">Tu plato está listo</h1>
                <p class="hint">Esto es lo que sale con tus respuestas.</p>
              </div>
              <CalorieResult v-model="goal" class="item" :estimate="estimate" :macros="macros" @complete="complete" />
              <h2 class="item mt-7 mb-1 font-bold" style="--i: 1">Tus respuestas <span class="font-normal text-mist">· toca una para cambiarla</span></h2>
              <button
                v-for="(item, i) in questions" :key="item.id" type="button" class="item press flex w-full justify-between gap-4 border-b border-white/12 py-3 text-left"
                :style="{ '--i': i + 2 }" @click="change(-1, () => quiz.edit(i))"
              >
                <span class="shrink-0 text-mist">{{ item.name }}</span>
                <span class="min-w-0 text-right font-semibold break-words">{{ quiz.skipped.includes(item.id) ? 'Sin responder' : summary(item, quiz.answers) }}</span>
              </button>
            </template>

            <div v-else class="item-title">
              <h1 tabindex="-1">Vamos a montar tu plato</h1>
              <p class="hint">Cada respuesta añade un ingrediente. Al terminar, la app te conocerá un poco mejor.</p>
            </div>
          </div>
        </Transition>
      </main>

      <footer v-show="quiz.question?.id !== 'likes'">
        <p v-if="failed && quiz.finished" role="alert" class="mb-3 rounded-2xl bg-white/10 px-4 py-3 text-center text-sm backdrop-blur-xl">
          No se han podido guardar tus respuestas.
          <button type="button" class="font-bold text-lime underline underline-offset-4" @click="router.push({ name: 'home' })">Entrar sin guardarlo</button>
        </p>
        <button type="button" class="glass-button glass-lime relative h-13 w-full overflow-hidden rounded-full font-bold disabled:opacity-35" :disabled="!canContinue || saving" @click="next()">
          <Transition name="swap">
            <span :key="button" class="absolute inset-0 grid place-items-center">{{ button }}</span>
          </Transition>
        </button>
      </footer>
    </div>
  </div>
</template>

<style src="@/assets/quiz.css"></style>

<style scoped>
.quiz {
  min-height: 100dvh;
  overflow-x: clip;
  background-image: radial-gradient(60rem 26rem at 50% -8rem, rgb(47 145 96 / 0.45), transparent);
  background-repeat: no-repeat;
}
.frame {
  display: grid;
  grid-template: auto auto 1fr auto / minmax(0, 1fr);
  min-height: 100dvh;
  max-width: 30rem;
  margin: auto;
  padding: 12px 20px 0;
}
.gone {
  visibility: hidden;
}
.plate {
  width: clamp(104px, 23dvh, 200px);
  margin: 4px auto 14px;
}
.big .plate {
  width: min(74vw, 42dvh, 320px);
  margin: 18px auto 26px;
}
/* Al final manda el resultado: el plato deja sitio para que se vea sin bajar. */
.done .plate {
  width: min(46vw, 24dvh, 220px);
  margin: 6px auto 16px;
}
h1 {
  font-size: clamp(1.5rem, 6.6vw, 1.9rem);
  font-weight: 700;
  line-height: 1.12;
  letter-spacing: -0.02em;
  text-wrap: balance;
  outline: none;
}
.hint {
  margin: 8px 0 18px;
  color: var(--color-mist);
}
.big .item-title {
  text-align: center;
}
.big .hint {
  max-width: 22rem;
  margin-inline: auto;
}
footer {
  position: sticky;
  bottom: 0;
  z-index: 15;
  padding: 14px 0 max(18px, env(safe-area-inset-bottom));
  background: linear-gradient(transparent, var(--color-night) 30%);
}

@media (max-height: 620px) and (max-width: 899px) {
  .plate {
    width: 80px;
    margin-bottom: 10px;
  }
  .done .plate {
    width: 104px;
    margin-bottom: 10px;
  }
  .hint {
    margin-bottom: 12px;
  }
}

/* En ordenador, el plato a la izquierda y las preguntas a la derecha. */
@media (min-width: 900px) {
  .frame {
    grid-template: auto 1fr auto / 1fr 1fr;
    column-gap: 72px;
    max-width: 66rem;
    padding: 28px 40px 24px;
  }
  header {
    grid-column: 1 / -1;
  }
  .plate,
  .big .plate,
  .done .plate {
    position: sticky;
    top: 21dvh;
    grid-row: 2 / 4;
    align-self: center;
    width: min(100%, 58dvh);
    margin: 0 auto;
  }
  .done .plate {
    align-self: start;
  }
  main {
    align-self: center;
    padding: 20px 0;
  }
  .big .item-title {
    text-align: left;
  }
  .big .hint {
    margin-inline: 0;
  }
}
</style>
