import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { emptyAnswers, questions, restoreAnswers, type Answers, type QuestionId } from '@/lib/quiz'

// Lo que se guarda en tu perfil.
export interface SavedQuiz {
  answers: Answers
  skipped: QuestionId[]
}

// Por dónde va el cuestionario y qué se ha contestado.
// Mientras contestas vive en la memoria. Al terminar, QuizView lo guarda en tu perfil.
export const useQuizStore = defineStore('quiz', () => {
  const answers = ref(emptyAnswers())
  const step = ref(-1) // -1 es la bienvenida, y questions.length es el resumen
  const editing = ref(false) // si venimos del resumen a cambiar una respuesta
  const skipped = ref<QuestionId[]>([])

  const question = computed(() => questions[step.value])
  const finished = computed(() => step.value >= questions.length)
  // Cuántos ingredientes hay en el plato.
  const served = computed(() => (editing.value ? questions.length : Math.max(0, step.value)))

  function next(skip = false) {
    const id = question.value?.id
    if (id) {
      skipped.value = skipped.value.filter((other) => other !== id)
      if (skip) skipped.value.push(id)
    }
    step.value = editing.value ? questions.length : step.value + 1
    editing.value = false
  }

  function back() {
    step.value = editing.value ? questions.length : Math.max(-1, step.value - 1)
    editing.value = false
  }

  function edit(index: number) {
    step.value = index
    editing.value = true
  }

  // Si ya lo hiciste, se abre por el resumen con tus respuestas. Si no, por la bienvenida.
  function start(saved: SavedQuiz | null) {
    answers.value = saved ? restoreAnswers(saved.answers) : emptyAnswers()
    skipped.value = questions.map(({ id }) => id).filter((id) => saved?.skipped?.includes(id))
    step.value = saved ? questions.length : -1
    editing.value = false
  }

  return { answers, step, editing, skipped, question, finished, served, next, back, edit, start }
})
