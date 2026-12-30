import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import { addDays, today, weekOf } from '@/lib/dates'
import { sumCalories, sumMacros, type Meal, type MealInput } from '@/lib/meals'
import type { Mascot } from '@/lib/mascot'
import { macroGoals, type Favorite } from '@/lib/nutrition'
import { useAuthStore } from './auth'
import type { SavedQuiz } from './quiz'

// Todo lo del diario: el día elegido, las comidas de su semana y el objetivo.
export const useDiaryStore = defineStore('diary', () => {
  const auth = useAuthStore()

  const selectedDay = ref(today())
  const meals = ref<Meal[]>([]) // las de la semana cargada, y las del día anterior
  const name = ref('')
  const goal = ref<number | null>(null)
  const proteinGoal = ref<number | null>(null)
  const fatGoal = ref<number | null>(null) // null: los macros los reparte la app
  const quiz = ref<SavedQuiz | null>(null) // tus respuestas del cuestionario
  const quizSeen = ref(true)
  const checklist = ref<string[] | null>(null) // null: aún no has elegido qué sale
  const favorites = ref<Favorite[]>([])
  const mascot = ref<Mascot | null>(null) // null: la de siempre, sin personalizar
  const weightGoal = ref<number | null>(null)
  const profileReady = ref(false) // hasta que no llega, no dejamos guardarlo
  const loading = ref(false)
  const failed = ref(false)

  const week = computed(() => weekOf(selectedDay.value))
  const dayMeals = computed(() => meals.value.filter((meal) => meal.eaten_on === selectedDay.value))
  const previousMeals = computed(() => {
    const previous = addDays(selectedDay.value, -1)
    return meals.value.filter((meal) => meal.eaten_on === previous)
  })
  const consumed = computed(() => sumCalories(dayMeals.value))

  const macros = computed(() => sumMacros(dayMeals.value))
  const withoutMacros = computed(() => dayMeals.value.filter((meal) => meal.protein === null && meal.calories > 0).length)

  const goals = computed(() => (goal.value && proteinGoal.value ? macroGoals(goal.value, proteinGoal.value, fatGoal.value) : null))

  // El cuestionario se abre solo una vez, a quien aún no tiene objetivo.
  let quizOffered = ''
  const offersQuiz = () => profileReady.value && !quizSeen.value && !goal.value && quizOffered !== auth.user?.id

  const caloriesOn = (day: string) => sumCalories(meals.value.filter((meal) => meal.eaten_on === day))

  // Qué parte del objetivo llevas, de 0 a 100, para dibujar los anillos.
  const progress = (calories: number) => (goal.value ? Math.min(100, (calories / goal.value) * 100) : 0)

  let lastRequest = 0
  let profileOwner = ''

  async function loadWeek() {
    const request = ++lastRequest
    loading.value = true
    failed.value = false
    const { data, error } = await supabase
      .from('meals')
      .select()
      .gte('eaten_on', addDays(week.value[0]!, -1)) // un día más, para que el lunes pueda repetir el domingo
      .lte('eaten_on', week.value[6]!)
      .order('created_at')
    // Si mientras tanto has pasado a otra semana, esta respuesta ya no sirve.
    if (request !== lastRequest) return
    loading.value = false
    if (error) failed.value = true
    else meals.value = data
  }

  async function loadProfile() {
    const { data, error } = await supabase.from('profiles').select().eq('id', auth.user!.id).single()
    if (error) {
      failed.value = true
      return
    }
    profileOwner = data.id
    name.value = data.name
    goal.value = data.daily_calorie_goal
    proteinGoal.value = data.daily_protein_goal
    fatGoal.value = data.daily_fat_goal
    quiz.value = data.quiz_answers as SavedQuiz | null
    quizSeen.value = data.quiz_seen_at !== null
    checklist.value = data.checklist
    favorites.value = data.favorites
    mascot.value = data.mascot
    weightGoal.value = data.weight_goal
    profileReady.value = true
  }

  // Al entrar en la pantalla: empezamos en el día de hoy.
  async function start() {
    selectedDay.value = today()
    meals.value = []
    // Tu perfil lo dejamos a la vista mientras se actualiza. Si es de otra cuenta, lo quitamos.
    if (profileOwner !== auth.user!.id) {
      name.value = auth.name
      goal.value = proteinGoal.value = fatGoal.value = quiz.value = checklist.value = mascot.value = weightGoal.value = null
      favorites.value = []
      profileReady.value = false
    }
    await load()
  }

  async function load() {
    await Promise.all([loadWeek(), loadProfile()])
  }

  async function selectDay(day: string) {
    const sameWeek = week.value.includes(day)
    selectedDay.value = day
    if (!sameWeek) {
      meals.value = []
      if (profileReady.value) await loadWeek()
      else await load()
    }
  }

  async function addMeal(input: MealInput) {
    const { data, error } = await supabase.from('meals').insert(input).select().single()
    if (error) throw error
    if (week.value.includes(data.eaten_on)) meals.value.push(data)
  }

  // Varias de una vez: se guardan todas o ninguna.
  async function addMeals(inputs: MealInput[]) {
    const { data, error } = await supabase.from('meals').insert(inputs).select()
    if (error) throw error
    meals.value.push(...data.filter((meal) => week.value.includes(meal.eaten_on)))
    return data.map((meal) => meal.id)
  }

  async function updateMeal(id: string, input: MealInput) {
    const { data, error } = await supabase.from('meals').update(input).eq('id', id).select().single()
    if (error) throw error
    meals.value = meals.value.map((meal) => (meal.id === id ? data : meal))
  }

  async function deleteMeal(id: string) {
    const { error } = await supabase.from('meals').delete().eq('id', id)
    if (error) throw error
    meals.value = meals.value.filter((meal) => meal.id !== id)
  }

  async function deleteMeals(ids: string[]) {
    const { error } = await supabase.from('meals').delete().in('id', ids)
    if (error) throw error
    meals.value = meals.value.filter((meal) => !ids.includes(meal.id))
  }

  async function saveName(next: string) {
    const { error } = await supabase.from('profiles').update({ name: next }).eq('id', auth.user!.id)
    if (error) throw error
    name.value = next
  }

  // Sin `fat`, el reparto de los macros lo hace la app.
  async function saveGoals(calories: number | null, protein: number | null, fat: number | null) {
    const { error } = await supabase
      .from('profiles')
      .update({ daily_calorie_goal: calories, daily_protein_goal: protein, daily_fat_goal: fat })
      .eq('id', auth.user!.id)
    if (error) throw error
    goal.value = calories
    proteinGoal.value = protein
    fatGoal.value = fat
  }

  async function saveChecklist(ids: string[]) {
    const { error } = await supabase.from('profiles').update({ checklist: ids }).eq('id', auth.user!.id)
    if (error) throw error
    checklist.value = ids
  }

  async function saveMascot(next: Mascot) {
    const { error } = await supabase.from('profiles').update({ mascot: next }).eq('id', auth.user!.id)
    if (error) throw error
    mascot.value = next
  }

  async function saveWeightGoal(next: number | null) {
    const { error } = await supabase.from('profiles').update({ weight_goal: next }).eq('id', auth.user!.id)
    if (error) throw error
    weightGoal.value = next
  }

  // Se ve al momento. Si falla, volvemos a lo que había.
  async function saveFavorites(next: Favorite[]) {
    const before = favorites.value
    favorites.value = next
    const { error } = await supabase.from('profiles').update({ favorites: next }).eq('id', auth.user!.id)
    if (!error) return
    if (favorites.value === next) favorites.value = before
    throw error
  }

  // Al salir del cuestionario. Sin respuestas es que ha dicho «Ahora no».
  // Sin objetivos, los que tuviera se quedan como están. Con ellos, los macros los vuelve a repartir la app.
  async function saveQuiz(answers?: SavedQuiz, newGoals?: { calories: number | null; protein: number | null }) {
    quizOffered = auth.user!.id
    const { error } = await supabase
      .from('profiles')
      .update({
        quiz_seen_at: new Date().toISOString(),
        ...(answers && { quiz_answers: answers }),
        ...(newGoals && { daily_calorie_goal: newGoals.calories, daily_protein_goal: newGoals.protein, daily_fat_goal: null }),
      })
      .eq('id', auth.user!.id)
    if (error) throw error
    quizSeen.value = true
    if (answers) quiz.value = answers
    if (newGoals) {
      goal.value = newGoals.calories
      proteinGoal.value = newGoals.protein
      fatGoal.value = null
    }
  }

  return {
    selectedDay, name, goal, proteinGoal, fatGoal, goals, quiz, checklist, favorites, mascot, weightGoal, offersQuiz, profileReady, loading, failed, week, dayMeals, previousMeals, consumed, macros, withoutMacros,
    caloriesOn, progress, start, load, loadProfile, selectDay, addMeal, addMeals, updateMeal, deleteMeal, deleteMeals, saveName, saveGoals, saveChecklist, saveMascot, saveWeightGoal, saveFavorites, saveQuiz,
  }
})
