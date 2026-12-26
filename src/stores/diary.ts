import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import { today, weekOf } from '@/lib/dates'
import { sumCalories, type Meal, type MealInput } from '@/lib/meals'
import { useAuthStore } from './auth'

// Todo lo del diario: el día elegido, las comidas de su semana y el objetivo.
export const useDiaryStore = defineStore('diary', () => {
  const auth = useAuthStore()

  const selectedDay = ref(today())
  const meals = ref<Meal[]>([]) // las de la semana cargada
  const name = ref('')
  const goal = ref<number | null>(null)
  const profileReady = ref(false) // hasta que no llega, no dejamos guardarlo
  const loading = ref(false)
  const failed = ref(false)

  const week = computed(() => weekOf(selectedDay.value))
  const dayMeals = computed(() => meals.value.filter((meal) => meal.eaten_on === selectedDay.value))
  const consumed = computed(() => sumCalories(dayMeals.value))

  const caloriesOn = (day: string) => sumCalories(meals.value.filter((meal) => meal.eaten_on === day))

  // Qué parte del objetivo llevas, de 0 a 100, para dibujar los anillos.
  const progress = (calories: number) => (goal.value ? Math.min(100, (calories / goal.value) * 100) : 0)

  let lastRequest = 0

  async function loadWeek() {
    const request = ++lastRequest
    loading.value = true
    failed.value = false
    const { data, error } = await supabase
      .from('meals')
      .select()
      .gte('eaten_on', week.value[0]!)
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
    name.value = data.name
    goal.value = data.daily_calorie_goal
    profileReady.value = true
  }

  // Al entrar en la pantalla: empezamos de cero, en el día de hoy.
  async function start() {
    selectedDay.value = today()
    meals.value = []
    name.value = auth.name
    goal.value = null
    profileReady.value = false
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

  async function saveProfile(newName: string, newGoal: number | null) {
    const { error } = await supabase
      .from('profiles')
      .update({ name: newName, daily_calorie_goal: newGoal })
      .eq('id', auth.user!.id)
    if (error) throw error
    name.value = newName
    goal.value = newGoal
  }

  return {
    selectedDay, name, goal, profileReady, loading, failed, week, dayMeals, consumed,
    caloriesOn, progress, start, load, selectDay, addMeal, updateMeal, deleteMeal, saveProfile,
  }
})
