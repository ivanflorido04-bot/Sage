import type { Database } from './database.types'

export type Meal = Database['public']['Tables']['meals']['Row']
export type MealInput = Database['public']['Tables']['meals']['Insert']

export const MAX_CALORIES = 20000

export const mealTypes = [
  { id: 'breakfast', label: 'Desayuno' },
  { id: 'lunch', label: 'Comida' },
  { id: 'dinner', label: 'Cena' },
  { id: 'snack', label: 'Snacks' },
]

// Al pulsar "Añadir comida", proponemos el momento según la hora.
export function mealTypeForNow(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'breakfast'
  if (hour < 17) return 'lunch'
  if (hour < 20) return 'snack'
  return 'dinner'
}

export const sumCalories = (meals: Meal[]) => meals.reduce((total, meal) => total + meal.calories, 0)

// Los macros del día. Las comidas apuntadas solo con calorías no los tienen.
export function sumMacros(meals: Meal[]) {
  const sum = (key: 'protein' | 'carbs' | 'fat') => meals.reduce((total, meal) => total + (meal[key] ?? 0), 0)
  return { protein: sum('protein'), carbs: sum('carbs'), fat: sum('fat') }
}

// Con punto en los miles: 1080 → "1.080".
export const formatNumber = (value: number) => String(value).replace(/\B(?=(\d{3})+$)/g, '.')

// Convierte lo escrito en un número entero, o null si no es válido.
export function parseCalories(text: string, min = 0): number | null {
  const clean = text.trim()
  if (!/^\d+$/.test(clean)) return null
  const value = Number(clean)
  return value >= min && value <= MAX_CALORIES ? value : null
}
