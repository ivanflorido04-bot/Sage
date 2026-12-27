import type { Task } from './checklist'
import type { Meal } from './meals'

export const animals = [
  { id: 'otter', label: 'Nutria' },
  { id: 'rabbit', label: 'Conejo' },
  { id: 'cat', label: 'Gato' },
  { id: 'panda', label: 'Panda' },
] as const

// base: el cuerpo. dark: orejas, colas y manchas.
export const colors = [
  { id: 'cinnamon', label: 'Canela', base: '#c98f61', dark: '#a06a41' },
  { id: 'cream', label: 'Crema', base: '#fff6e4', dark: '#f0cfa0' },
  { id: 'snow', label: 'Nieve', base: '#ffffff', dark: '#39443e' },
  { id: 'sage', label: 'Salvia', base: '#b9d8a4', dark: '#7fb079' },
  { id: 'peach', label: 'Melocotón', base: '#ffc9a8', dark: '#f0976f' },
  { id: 'sky', label: 'Cielo', base: '#bfdcf5', dark: '#86b4de' },
  { id: 'lilac', label: 'Lila', base: '#d9caf3', dark: '#ab93dc' },
] as const

export const builds = [
  { id: 'strong', label: 'Con músculos' },
  { id: 'soft', label: 'Sin músculos' },
] as const

export const extras = [
  { id: 'none', label: 'Nada' },
  { id: 'band', label: 'Cinta' },
  { id: 'leaf', label: 'Hojita' },
  { id: 'glasses', label: 'Gafas' },
  { id: 'scarf', label: 'Pañuelo' },
  { id: 'cap', label: 'Gorra' },
] as const

export interface Mascot {
  animal: (typeof animals)[number]['id']
  color: (typeof colors)[number]['id']
  build: (typeof builds)[number]['id']
  extra: (typeof extras)[number]['id']
}

export const defaultMascot: Mascot = { animal: 'otter', color: 'cinnamon', build: 'strong', extra: 'none' }

// El color con el que mejor se reconoce a cada uno, al elegirlo por primera vez.
export const naturalColor: Record<Mascot['animal'], Mascot['color']> = { otter: 'cinnamon', rabbit: 'cream', cat: 'peach', panda: 'snow' }

export type Mood = 'happy' | 'hungry' | 'party' | 'asleep'
export const moodLabels: Record<Mood, string> = { happy: 'está contenta', hungry: 'tiene hambre', party: 'celebra tu día completo', asleep: 'está durmiendo' }

const hungryAfter = 5 // horas sin apuntar nada

// Cómo se siente hoy. Nunca se enfada ni se pone triste por lo que comes.
export function moodFor(tasks: Task[], meals: Meal[], now: Date): Mood {
  if (tasks.length && tasks.every((task) => task.meals.length)) return 'party'
  const hour = now.getHours()
  if (hour >= 23 || hour < 7) return 'asleep'
  const last = Math.max(new Date(now).setHours(7, 0, 0, 0), ...meals.map((meal) => Date.parse(meal.created_at)))
  return now.getTime() - last > hungryAfter * 3_600_000 ? 'hungry' : 'happy'
}
