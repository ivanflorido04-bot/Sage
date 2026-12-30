import { today } from './dates'
import { mealTypes, type Meal } from './meals'
import { supabase } from './supabase'

const PAGE = 1000 // Supabase devuelve como mucho mil filas de una vez

async function allMeals() {
  const meals: Meal[] = []
  while (true) {
    const { data, error } = await supabase.from('meals').select().order('eaten_on').order('created_at').order('id').range(meals.length, meals.length + PAGE - 1)
    if (error) throw error
    meals.push(...data)
    if (data.length < PAGE) return meals
  }
}

function download(name: string, type: string, content: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content], { type }))
  link.download = `${name}-${today()}.${type.includes('csv') ? 'csv' : 'json'}`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}

// Un texto que empieza por = + - o @ Excel lo tomaría por una fórmula: el apóstrofo lo evita.
const cell = (value: string | number | null) => {
  if (typeof value === 'number') return String(value).replace('.', ',')
  const text = (value ?? '').replace(/^[=+\-@\t\r]/, "'$&")
  return /[;"\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text
}

// Con ; y coma decimal, como lo espera Excel en español. El carácter del principio le avisa de que hay tildes.
export function mealsTable(meals: Meal[]) {
  const label = (id: string) => mealTypes.find((type) => type.id === id)?.label ?? id
  const rows = meals.map((meal) => [meal.eaten_on, label(meal.meal_type), meal.name, meal.grams, meal.grams ? meal.unit : '', meal.calories, meal.protein, meal.carbs, meal.fat])
  const titles = ['Día', 'Momento', 'Comida', 'Cantidad', 'Unidad', 'Calorías (kcal)', 'Proteína (g)', 'Hidratos (g)', 'Grasa (g)']
  return `\uFEFF${[titles, ...rows].map((row) => row.map(cell).join(';')).join('\r\n')}`
}

export async function downloadMeals() {
  download('mis-comidas', 'text/csv;charset=utf-8', mealsTable(await allMeals()))
}

export async function downloadAll() {
  const [meals, profile, foods, weights] = await Promise.all([
    allMeals(),
    supabase.from('profiles').select().single(),
    supabase.from('foods').select().order('name'),
    supabase.from('weights').select('measured_on, kg').order('measured_on'),
  ])
  const failed = profile.error ?? foods.error ?? weights.error
  if (failed) throw failed
  download('mis-datos', 'application/json', JSON.stringify({ perfil: profile.data, comidas: meals, alimentos: foods.data, pesos: weights.data }, null, 2))
}
