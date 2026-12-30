import { estimateCalories } from './calories'
import { daysBetween } from './dates'
import { formatDecimal } from './nutrition'
import { restoreAnswers, type Answers, type QuestionId } from './quiz'
import type { SavedQuiz } from '@/stores/quiz'

export interface Weight {
  day: string
  kg: number
}
export interface TrendPoint extends Weight {
  trend: number
}

export const MIN_KG = 30
export const MAX_KG = 300

// El peso sube y baja cada día por el agua o la sal. La tendencia se acerca a cada dato sin creérselo del todo:
// cuanto más tiempo ha pasado desde el anterior, más caso le hace.
export function withTrend(weights: Weight[]): TrendPoint[] {
  let trend = weights[0]?.kg ?? 0
  let last = weights[0]?.day ?? ''
  return weights.map(({ day, kg }) => {
    trend += (kg - trend) * (1 - 0.5 ** (daysBetween(last, day) / 10))
    last = day
    return { day, kg, trend }
  })
}

// Lo que ha cambiado la tendencia en las últimas cuatro semanas, o desde que empezaste si hace menos.
export function recentChange(points: TrendPoint[]) {
  const last = points.at(-1)
  if (!last) return null
  const since = points.filter(({ day }) => daysBetween(day, last.day) >= 28).at(-1) ?? points[0]!
  const days = daysBetween(since.day, last.day)
  if (days < 7) return null
  return { kg: Math.round((last.trend - since.trend) * 10) / 10, weeks: Math.round(days / 7) }
}

export function changeText(points: TrendPoint[]): string {
  const change = recentChange(points)
  if (!change) return 'En una semana verás tu tendencia'
  const time = change.weeks === 1 ? 'una semana' : `${change.weeks} semanas`
  if (Math.abs(change.kg) < 0.2) return `Te mantienes desde hace ${time}`
  return `Has ${change.kg < 0 ? 'bajado' : 'subido'} ${formatDecimal(Math.abs(change.kg))} kg en ${time}`
}

// Una curva suave que pasa por todos los puntos.
export function curve(points: [x: number, y: number][]): string {
  return points.map(([x, y], i) => {
    const before = points[i - 1]
    if (!before) return `M${x} ${y}`
    const middle = (before[0] + x) / 2
    return `C${middle} ${before[1]} ${middle} ${y} ${x} ${y}`
  }).join('')
}

// Las rayas del gráfico, en números redondos.
export function scale(values: number[]) {
  const low = Math.min(...values) - 0.3
  const high = Math.max(...values) + 0.3
  const step = [1, 2, 5, 10, 20, 50].find((size) => (high - low) / size <= 4) ?? 100
  const from = Math.floor(low / step) * step
  const to = Math.max(from + step * 2, Math.ceil(high / step) * step)
  return { from, to, ticks: Array.from({ length: (to - from) / step + 1 }, (_, i) => from + i * step) }
}

// Lo mínimo que dejamos poner de meta: por debajo de un índice de masa de 18,5 no sería sano.
export const lowestGoal = (height: number) => Math.ceil(18.5 * (height / 100) ** 2)

// Si tu peso ya no es el del cuestionario, tus calorías tampoco. Conserva lo que ajustaras a mano.
export function newGoals(answers: Answers, skipped: QuestionId[], goal: number, kg: number) {
  const weight = Math.round(kg)
  const before = estimateCalories(answers, skipped)
  const after = estimateCalories({ ...answers, weight }, skipped)
  if (before.status !== 'ready' || after.status !== 'ready') return null
  const calories = Math.max(after.minimum, goal + after.goal - before.goal)
  return calories === goal ? null : { weight, calories, protein: after.protein, difference: weight - answers.weight }
}

// A un menor no le proponemos una meta de peso.
export const canHaveGoal = (quiz: SavedQuiz | null) => !quiz || restoreAnswers(quiz.answers).age >= 18
