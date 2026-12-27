import type { Meal } from './meals'

// Un alimento, plato o suplemento. Los valores son siempre por 100 g o 100 ml.
export interface FoodItem {
  id: string
  name: string
  kind: 'food' | 'dish' | 'supplement'
  unit: 'g' | 'ml'
  calories: number
  protein: number
  carbs: number
  fat: number
  serving: string // cómo se llama una ración: unidad, vaso, puñado…
  servingGrams: number
  words: string // otras palabras para encontrarlo
  mine: boolean
}

// Una cantidad de un alimento, antes de guardarla. La proponen la voz y la foto.
export interface Portion {
  id: number
  food: FoodItem
  grams: number
  estimated: boolean // los valores los ha calculado la IA, no salen de la base de alimentos
  options?: { food: FoodItem; grams: number }[] // otros alimentos que encajan con lo que has dicho
}

// Un alimento favorito, con la cantidad que sueles tomar.
export interface Favorite {
  name: string
  grams: number
}

export interface Macros {
  protein: number
  carbs: number
  fat: number
}

// Reparte las calorías del día: la proteína que toca, un 30 % de grasa y el resto, hidratos.
export function macroGoals(calories: number, proteinGoal: number): Macros {
  const protein = Math.min(proteinGoal, Math.round((calories * 0.35) / 4))
  const fat = Math.round((calories * 0.3) / 9)
  return { protein, fat, carbs: Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4)) }
}

const oneDecimal = (value: number) => Math.round(value * 10) / 10

// Lo que aporta una cantidad concreta: una regla de tres.
export function portion(food: FoodItem, grams: number) {
  const part = grams / 100
  return {
    calories: Math.round(food.calories * part),
    protein: oneDecimal(food.protein * part),
    carbs: oneDecimal(food.carbs * part),
    fat: oneDecimal(food.fat * part),
  }
}

// Al editar una comida ya apuntada, recuperamos su alimento a partir de lo que guardó.
export function foodFromMeal(meal: Meal, known?: FoodItem): FoodItem | null {
  if (!meal.grams || meal.protein === null || meal.carbs === null || meal.fat === null) return null
  // Si el alimento sigue igual, mejor el original: no arrastra redondeos.
  if (known) {
    const now = portion(known, meal.grams)
    if (now.calories === meal.calories && now.protein === meal.protein && now.carbs === meal.carbs && now.fat === meal.fat) return known
  }
  const per100 = (value: number) => (value / meal.grams!) * 100
  return {
    id: meal.id, name: meal.name, kind: 'food', unit: meal.unit === 'ml' ? 'ml' : 'g',
    calories: per100(meal.calories), protein: per100(meal.protein), carbs: per100(meal.carbs), fat: per100(meal.fat),
    serving: known?.serving ?? 'ración', servingGrams: known?.servingGrams ?? meal.grams, words: '', mine: false,
  }
}

// "Plátano" y "platano" son lo mismo para el buscador.
export const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

// Tienen que aparecer todas las palabras. Primero, los que empiezan por lo escrito.
export function searchFoods(foods: FoodItem[], query: string): FoodItem[] {
  const wanted = plain(query).split(/\s+/).filter(Boolean)
  if (!wanted.length) return foods
  const rank = (food: FoodItem) => {
    const name = plain(food.name)
    if (name.startsWith(wanted[0]!)) return 0
    return name.includes(` ${wanted[0]}`) ? 1 : 2
  }
  return foods
    .filter((food) => {
      const text = plain(`${food.name} ${food.words}`)
      return wanted.every((word) => text.includes(word))
    })
    .sort((a, b) => rank(a) - rank(b) || a.name.length - b.name.length)
}

// Con coma y como mucho un decimal: 12.34 → "12,3".
export const formatDecimal = (value: number) => String(oneDecimal(value)).replace('.', ',')

// Acepta coma o punto. Devuelve null si no es un número o se sale de los límites.
export function parseDecimal(text: string, min: number, max: number): number | null {
  const clean = text.trim().replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(clean)) return null
  const value = Number(clean)
  return value >= min && value <= max ? value : null
}
