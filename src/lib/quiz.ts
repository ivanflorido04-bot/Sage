import type { Food } from './foods'

export interface Option {
  id: string
  label: string
}

export interface Answers {
  goal: string
  sex: string
  age: number
  height: number
  weight: number
  movement: number
  meals: string[]
  diet: string
  avoid: string[]
  likes: Food[]
  budget: number
  minutes: number
  people: number
  hard: string[]
}

export const emptyAnswers = (): Answers => ({
  goal: '', sex: '', age: 30, height: 170, weight: 70, movement: 1, meals: [],
  diet: '', avoid: [], likes: [], budget: 50, minutes: 20, people: 1, hard: [],
})

// Recupera las respuestas guardadas. Si falta alguna o ya no encaja, se queda la de partida.
export function restoreAnswers(saved: Partial<Record<keyof Answers, unknown>>): Answers {
  const answers = emptyAnswers()
  const valid = Object.entries(saved).filter(([key, value]) => {
    const start = answers[key as keyof Answers]
    return start !== undefined && typeof value === typeof start && Array.isArray(value) === Array.isArray(start)
  })
  Object.assign(answers, Object.fromEntries(valid))
  if (!movementLevels[answers.movement]) answers.movement = emptyAnswers().movement
  return answers
}

export type QuestionId = 'goal' | 'about' | 'body' | 'movement' | 'meals' | 'diet' | 'avoid' | 'likes' | 'budget' | 'cooking' | 'hard'

export interface Question {
  id: QuestionId
  name: string // el nombre corto, para el resumen final
  title: string
  hint: (answers: Answers) => string // puede responder a lo que acabas de contar
  food: Food // el ingrediente que añade al plato
  place: [number, number] // dónde cae, con el centro del plato en 0, 0
  options?: Option[]
  none?: Option // la opción que desmarca las demás
  required?: boolean
}

export const sexes: Option[] = [
  { id: 'female', label: 'Mujer' },
  { id: 'male', label: 'Hombre' },
  { id: 'unspecified', label: 'Prefiero no decirlo' },
]

export const movementLevels = [
  { label: 'Muy poco', text: 'Paso casi todo el día en una silla.' },
  { label: 'Algo', text: 'Camino a menudo o hago algo suave.' },
  { label: 'Bastante', text: 'Hago deporte varios días a la semana.' },
  { label: 'Mucho', text: 'Entreno casi a diario o trabajo con el cuerpo.' },
]

const goalReply: Record<string, string> = {
  lose: 'Vamos a hacerlo sin prisas ni castigos.',
  muscle: 'Perfecto, la proteína tendrá su sitio.',
  save: 'Tu bolsillo también cuenta aquí.',
}

export const questions: Question[] = [
  {
    id: 'goal', name: 'Objetivo', title: '¿Qué te trae por aquí?', food: 'avocado', place: [-20, -41], required: true,
    hint: () => 'Elige lo que más pese ahora. Podrás cambiarlo.',
    options: [
      { id: 'lose', label: 'Perder peso' },
      { id: 'keep', label: 'Mantenerme como estoy' },
      { id: 'muscle', label: 'Ganar músculo' },
      { id: 'better', label: 'Comer mejor, sin más' },
      { id: 'save', label: 'Organizarme y gastar menos' },
    ],
  },
  {
    id: 'about', name: 'Sobre ti', title: 'Cuéntame un poco de ti', food: 'tomato', place: [17, -44],
    hint: (a) => `${goalReply[a.goal] ?? 'Buen punto de partida.'} Esto ajusta tus calorías.`,
  },
  {
    id: 'body', name: 'Medidas', title: '¿Cuánto mides y pesas?', food: 'egg', place: [44, -17],
    hint: () => 'Desliza las reglas. Solo lo ves tú.',
  },
  {
    id: 'movement', name: 'Movimiento', title: '¿Cuánto te mueves un día normal?', food: 'broccoli', place: [43, 20],
    hint: () => 'Cuenta el trabajo, los paseos y el deporte.',
  },
  {
    id: 'meals', name: 'Comidas', title: '¿Cuándo sueles comer?', food: 'salmon', place: [14, 45],
    hint: () => 'Toca los momentos de tu día.',
    options: [
      { id: 'breakfast', label: 'Desayuno' },
      { id: 'morning', label: 'Media mañana' },
      { id: 'lunch', label: 'Comida' },
      { id: 'afternoon', label: 'Merienda' },
      { id: 'dinner', label: 'Cena' },
    ],
  },
  {
    id: 'diet', name: 'Forma de comer', title: '¿Cómo comes?', food: 'lemon', place: [-22, 42],
    hint: () => 'Para no proponerte nada que no comas.',
    options: [
      { id: 'all', label: 'De todo' },
      { id: 'vegetarian', label: 'Vegetariana' },
      { id: 'vegan', label: 'Vegana' },
      { id: 'pescatarian', label: 'Pescetariana' },
      { id: 'no-pork', label: 'Sin cerdo' },
      { id: 'flexible', label: 'Flexible' },
    ],
  },
  {
    id: 'avoid', name: 'Evitar', title: '¿Hay algo que no puedas tomar?', food: 'rice', place: [-46, 14],
    hint: () => 'Alergias o intolerancias. Marca todas.',
    options: [
      { id: 'gluten', label: 'Gluten' },
      { id: 'lactose', label: 'Lactosa' },
      { id: 'nuts', label: 'Frutos secos' },
      { id: 'egg', label: 'Huevo' },
      { id: 'fish', label: 'Pescado' },
      { id: 'seafood', label: 'Marisco' },
      { id: 'soy', label: 'Soja' },
    ],
    none: { id: 'none', label: 'Nada en especial' },
  },
  {
    id: 'likes', name: 'Te gusta', title: '¿Te lo comerías?', food: 'carrot', place: [-45, -19],
    hint: () => 'Desliza a la derecha si te gusta, y a la izquierda si no.',
  },
  {
    id: 'budget', name: 'Presupuesto', title: '¿Cuánto quieres gastar en comida?', food: 'lentils', place: [-12, -10],
    hint: () => 'Por persona y semana. Sirve cualquier cantidad.',
  },
  {
    id: 'cooking', name: 'Cocina', title: '¿Cuánto tiempo tienes para cocinar?', food: 'cucumber', place: [18, -10],
    hint: (a) => `${a.budget <= 35 ? 'Con poco se come muy bien. ' : ''}Piensa en un día entre semana.`,
  },
  {
    id: 'hard', name: 'Te cuesta', title: '¿Qué te lo pone difícil?', food: 'leaf', place: [2, 16],
    hint: () => 'Lo último. Así sabré en qué ayudarte primero.',
    options: [
      { id: 'time', label: 'Falta de tiempo' },
      { id: 'snacking', label: 'Picar entre horas' },
      { id: 'out', label: 'Comer fuera' },
      { id: 'ideas', label: 'No sé qué cocinar' },
      { id: 'bored', label: 'Me aburro pronto' },
      { id: 'planning', label: 'Planificar' },
    ],
  },
]

const tastes: { id: Food; label: string }[] = [
  { id: 'avocado', label: 'Aguacate' },
  { id: 'salmon', label: 'Salmón' },
  { id: 'lentils', label: 'Lentejas' },
  { id: 'broccoli', label: 'Brócoli' },
  { id: 'egg', label: 'Huevos' },
  { id: 'carrot', label: 'Zanahoria' },
  { id: 'rice', label: 'Arroz' },
  { id: 'cucumber', label: 'Pepino' },
]

// Cinco alimentos, sin los que ya ha dicho que no come.
export function tastesFor({ diet, avoid }: Answers) {
  const noFish = diet === 'vegan' || diet === 'vegetarian' || avoid.includes('fish')
  const noEgg = diet === 'vegan' || avoid.includes('egg')
  return tastes.filter(({ id }) => !(id === 'salmon' && noFish) && !(id === 'egg' && noEgg)).slice(0, 5)
}

// ¿Está contestada?
export function isAnswered(id: QuestionId, a: Answers): boolean {
  switch (id) {
    case 'goal': return a.goal !== ''
    case 'about': return a.sex !== ''
    case 'diet': return a.diet !== ''
    case 'meals': return a.meals.length > 0
    case 'avoid': return a.avoid.length > 0
    case 'hard': return a.hard.length > 0
    default: return true
  }
}

// La respuesta en una línea, para el resumen final.
export function summary(question: Question, a: Answers): string {
  const labels = (ids: string[]) =>
    [...(question.options ?? []), ...(question.none ? [question.none] : [])]
      .filter((option) => ids.includes(option.id)).map((option) => option.label).join(', ')
  switch (question.id) {
    case 'goal': return labels([a.goal])
    case 'about': return `${a.age} años`
    case 'body': return `${a.height} cm, ${a.weight} kg`
    case 'movement': return movementLevels[a.movement]!.label
    case 'meals': return `${a.meals.length} al día`
    case 'diet': return labels([a.diet])
    case 'avoid': return labels(a.avoid)
    case 'likes': return tastes.filter(({ id }) => a.likes.includes(id)).map(({ label }) => label).join(', ') || 'Ninguno de estos'
    case 'budget': return `${a.budget} € por semana`
    case 'cooking': return `${a.minutes} min, para ${a.people}`
    case 'hard': return labels(a.hard)
  }
}
