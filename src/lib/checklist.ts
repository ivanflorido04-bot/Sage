import { mealTypes, type Meal } from './meals'
import { portion, type FoodItem } from './nutrition'

export interface Task {
  id: string // el momento del día o el nombre del suplemento
  label: string
  food?: FoodItem // solo en los suplementos
  meals: Meal[] // lo apuntado que la da por hecha
}

export const defaultChecklist = ['breakfast', 'lunch', 'dinner']

// No guardamos qué está hecho: se deduce de lo que has apuntado ese día.
export function tasksFor(chosen: string[], meals: Meal[], byName: (name: string) => FoodItem | undefined): Task[] {
  const isSupplement = (meal: Meal) => byName(meal.name)?.kind === 'supplement'
  return chosen.flatMap((id): Task[] => {
    const moment = mealTypes.find((type) => type.id === id)
    // Tomarte la creatina por la mañana no es desayunar.
    if (moment) return [{ id, label: moment.label, meals: meals.filter((meal) => meal.meal_type === id && !isSupplement(meal)) }]
    const food = byName(id)
    if (food?.kind !== 'supplement') return [] // lo has borrado
    return [{ id, label: shortName(id), food, meals: meals.filter((meal) => meal.name === id) }]
  })
}

// "Proteína de suero (whey)" → "Proteína de suero"
export const shortName = (name: string) => name.replace(/\s*\(.*\)$/, '') || name

// Lo que se apunta al marcar un suplemento: su ración habitual.
export function supplementMeal(food: FoodItem, day: string) {
  return { eaten_on: day, meal_type: 'snack', name: food.name, grams: food.servingGrams, unit: food.unit, ...portion(food, food.servingGrams) }
}
