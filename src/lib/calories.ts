import type { Answers, QuestionId } from './quiz'

export type Estimate =
  | { status: 'missing'; question: QuestionId } // falta una respuesta necesaria
  | { status: 'minor' }
  | { status: 'ready'; goal: number; spent: number; minimum: number; reason: string; protein: number }

// Cuánto se multiplica el gasto en reposo según el movimiento, de «Muy poco» a «Mucho».
const activity = [1.2, 1.375, 1.55, 1.725]

// La parte de la fórmula que cambia con el sexo. Si no se dice, el punto medio.
const sexOffset: Record<string, number> = { female: -161, male: 5, unspecified: -78 }
const lowest: Record<string, number> = { female: 1200, male: 1500, unspecified: 1350 }

const round = (calories: number) => Math.round(calories / 50) * 50
const needed: QuestionId[] = ['about', 'body', 'movement']

// Gramos de proteína al día. Más si pierdes peso, ganas músculo o te mueves bastante.
function proteinFor({ goal, height, weight, movement }: Answers) {
  const perKilo = goal === 'muscle' ? 1.8 : goal === 'lose' ? 1.6 : movement >= 2 ? 1.4 : 1.2
  // Con mucho peso de más, la cuenta se dispara: usamos como mucho el de un índice de masa de 25.
  return Math.round((perKilo * Math.min(weight, 25 * (height / 100) ** 2)) / 5) * 5
}

// Estima las calorías de un día con la fórmula de Mifflin-St Jeor. Es una orientación, no un consejo médico.
export function estimateCalories(a: Answers, skipped: QuestionId[] = []): Estimate {
  const question = needed.find((id) => skipped.includes(id)) ?? (a.sex ? undefined : 'about')
  if (question) return { status: 'missing', question }
  // La fórmula es para adultos: quien aún crece necesita otra cosa.
  if (a.age < 18) return { status: 'minor' }

  const resting = 10 * a.weight + 6.25 * a.height - 5 * a.age + sexOffset[a.sex]!
  const spent = round(resting * activity[a.movement]!)
  // Nunca por debajo de lo que gasta el cuerpo en reposo ni del mínimo general.
  const minimum = Math.ceil(Math.max(resting, lowest[a.sex]!) / 50) * 50
  const protein = proteinFor(a)
  const ready = (goal: number, reason: string): Estimate =>
    goal < minimum
      ? { status: 'ready', goal: minimum, spent, minimum, protein, reason: 'Es el mínimo que proponemos: comer menos no te haría bien.' }
      : { status: 'ready', goal, spent, minimum, protein, reason }

  if (a.goal === 'lose') {
    const massIndex = a.weight / (a.height / 100) ** 2
    if (massIndex < 20) return ready(spent, 'Con tus medidas no te conviene perder peso, así que no restamos nada.')
    const goal = round(spent - Math.min(500, spent * 0.15))
    return ready(goal, `Restamos ${spent - goal} para perder peso poco a poco.`)
  }
  if (a.goal === 'muscle') {
    const goal = round(spent + Math.min(300, spent * 0.1))
    return ready(goal, `Sumamos ${goal - spent} para ganar músculo.`)
  }
  return ready(spent, 'Es lo que necesitas para mantenerte.')
}
