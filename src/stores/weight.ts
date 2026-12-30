import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import { withTrend, type Weight } from '@/lib/weight'
import { useAuthStore } from './auth'

// Lo que has pesado cada día, del más antiguo al más reciente.
export const useWeightStore = defineStore('weight', () => {
  const auth = useAuthStore()
  const weights = ref<Weight[]>([])
  const state = ref<'loading' | 'ready' | 'failed'>('loading')
  let owner = ''

  const points = computed(() => withTrend(weights.value))
  const latest = computed(() => points.value.at(-1))
  const on = (day: string) => weights.value.find((weight) => weight.day === day)

  async function load() {
    const id = auth.user!.id
    // Si es otra cuenta, no dejamos a la vista lo de la anterior.
    if (owner !== id) weights.value = []
    if (owner !== id || state.value === 'failed') state.value = 'loading'
    owner = id
    const { data, error } = await supabase.from('weights').select('measured_on, kg').order('measured_on', { ascending: false }).limit(1000)
    if (owner !== id) return
    if (error) {
      if (state.value === 'loading') state.value = 'failed'
      return
    }
    weights.value = data.map(({ measured_on, kg }) => ({ day: measured_on, kg })).reverse()
    state.value = 'ready'
  }

  // Uno por día: si ese día ya tenía, lo cambia.
  async function save(day: string, kg: number) {
    const { error } = await supabase.from('weights').upsert({ measured_on: day, kg }, { onConflict: 'user_id,measured_on' })
    if (error) throw error
    weights.value = [...weights.value.filter((weight) => weight.day !== day), { day, kg }].sort((a, b) => a.day.localeCompare(b.day))
  }

  async function remove(day: string) {
    const { error } = await supabase.from('weights').delete().eq('measured_on', day)
    if (error) throw error
    weights.value = weights.value.filter((weight) => weight.day !== day)
  }

  return { points, latest, state, on, load, save, remove }
})
