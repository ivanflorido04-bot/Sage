import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { canPush, currentSubscription, saveDevice, subscribe, unsubscribe } from '@/lib/push'
import { supabase } from '@/lib/supabase'

export type ReminderMeal = 'breakfast' | 'lunch' | 'dinner'
export interface Reminder {
  at: string // «15:30»
  active: boolean
}

// Entre estas horas, para que un aviso sea siempre del día en el que estás.
export const FIRST_TIME = '05:00'
export const LAST_TIME = '23:30'

const suggested = (): Record<ReminderMeal, Reminder> => ({
  breakfast: { at: '10:30', active: true },
  lunch: { at: '15:30', active: true },
  dinner: { at: '22:00', active: true },
})

// Los avisos para apuntar las comidas. Las horas son de tu cuenta; encenderlos, de cada dispositivo.
export const useRemindersStore = defineStore('reminders', () => {
  const meals = ref(suggested())
  const subscribed = ref(false)
  const permission = ref<NotificationPermission>(canPush ? Notification.permission : 'default')
  const ready = ref(false) // hasta que no llegan tus horas, no dejamos cambiarlas
  const failed = ref(false)
  const on = computed(() => subscribed.value && permission.value === 'granted')

  // Al abrir la app. Si este dispositivo tiene los avisos encendidos, apuntamos que la has abierto.
  async function load() {
    meals.value = suggested()
    subscribed.value = ready.value = failed.value = false
    const { data, error } = await supabase.from('reminders').select('meal_type, remind_at, active')
    if (error) {
      failed.value = true
      return
    }
    for (const { meal_type, remind_at, active } of data) meals.value[meal_type] = { at: remind_at.slice(0, 5), active }
    ready.value = true

    const subscription = await currentSubscription()
    if (!subscription || Notification.permission !== 'granted') return
    try {
      await saveDevice(subscription)
      subscribed.value = true
    } catch (problem) {
      // Era de otra cuenta: aquí empiezan apagados. Si solo falla la conexión, siguen como estaban.
      if ((problem as { code?: string }).code === '42501') await subscription.unsubscribe()
      else subscribed.value = true
    }
  }

  async function save(ids: ReminderMeal[]) {
    const rows = ids.map((id) => ({ meal_type: id, remind_at: meals.value[id].at, active: meals.value[id].active }))
    const { error } = await supabase.from('reminders').upsert(rows)
    if (error) throw error
  }

  // Devuelve false si no has dado permiso.
  async function turnOn() {
    permission.value = await Notification.requestPermission()
    if (permission.value !== 'granted') return false
    await save(['breakfast', 'lunch', 'dinner'])
    await subscribe()
    subscribed.value = true
    return true
  }

  async function turnOff() {
    await unsubscribe()
    subscribed.value = false
  }

  // Se ve al momento. Si falla, volvemos a lo que había.
  async function change(id: ReminderMeal, next: Partial<Reminder>) {
    const before = meals.value[id]
    const after = { ...before, ...next }
    meals.value[id] = after
    try {
      await save([id])
    } catch (problem) {
      meals.value[id] = before
      throw problem
    }
  }

  return { meals, on, permission, ready, failed, load, turnOn, turnOff, change }
})
