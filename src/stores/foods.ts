import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { Database } from '@/lib/database.types'
import { foodBase } from '@/lib/foodBase'
import type { FoodItem } from '@/lib/nutrition'
import { supabase } from '@/lib/supabase'

type FoodRow = Database['public']['Tables']['foods']['Row']
export type FoodInput = Database['public']['Tables']['foods']['Insert']

const toItem = (row: FoodRow): FoodItem => ({
  id: row.id, name: row.name, kind: row.kind === 'supplement' || row.kind === 'dish' ? row.kind : 'food', unit: row.unit === 'ml' ? 'ml' : 'g',
  calories: row.calories, protein: row.protein, carbs: row.carbs, fat: row.fat,
  serving: 'ración', servingGrams: row.serving_grams, words: '', mine: true, recipe: row.recipe ?? undefined,
})

// Los alimentos que puedes apuntar: los de la app y los alimentos y platos que has creado tú.
export const useFoodsStore = defineStore('foods', () => {
  const mine = ref<FoodItem[]>([])
  const recentNames = ref<string[]>([])
  const failed = ref(false)

  const all = computed(() => [...mine.value, ...foodBase])
  const byName = (name: string) => all.value.find((food) => food.name === name)

  // Lo último que has apuntado, sin repetir.
  const recent = computed(() =>
    recentNames.value.map(byName).filter((food) => food !== undefined).slice(0, 6),
  )

  async function load() {
    const [foods, meals] = await Promise.all([
      supabase.from('foods').select().order('name'),
      supabase.from('meals').select('name').order('created_at', { ascending: false }).limit(60),
    ])
    failed.value = !!foods.error
    if (foods.data) mine.value = foods.data.map(toItem)
    if (meals.data) recentNames.value = [...new Set(meals.data.map((meal) => meal.name))]
  }

  function remember(name: string) {
    recentNames.value = [name, ...recentNames.value.filter((other) => other !== name)]
  }

  // Con id, cambia uno que ya existe. Sin él, lo crea.
  async function save(input: FoodInput, id?: string) {
    const table = supabase.from('foods')
    const { data, error } = await (id ? table.update(input).eq('id', id) : table.insert(input)).select().single()
    if (error) throw error
    const item = toItem(data)
    mine.value = [item, ...mine.value.filter((food) => food.id !== item.id)]
    return item
  }

  async function remove(id: string) {
    const { error } = await supabase.from('foods').delete().eq('id', id)
    if (error) throw error
    mine.value = mine.value.filter((food) => food.id !== id)
  }

  return { mine, all, recent, failed, byName, load, remember, save, remove }
})
