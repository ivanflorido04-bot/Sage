import { FunctionsHttpError } from '@supabase/supabase-js'
import type { FoodItem, Portion } from './nutrition'
import { supabase } from './supabase'

interface Answer {
  items: { name: string; match: string; grams: number; calories: number; protein: number; carbs: number; fat: number }[]
}

const messages: Record<string, string> = {
  setup: 'El reconocimiento de fotos todavía no está configurado.',
  limit: 'Has llegado al límite de fotos de hoy. Puedes buscar el alimento a mano.',
  busy: 'Ahora mismo hay mucha gente usándolo. Prueba otra vez en un minuto.',
  slow: 'La IA está tardando demasiado en contestar. Prueba otra vez en un rato o busca el alimento a mano.',
  ai: 'La IA no ha sabido contestar. Prueba otra vez o busca el alimento a mano.',
  session: 'Tu sesión ha caducado. Vuelve a entrar y prueba otra vez.',
  image: 'No se ha podido abrir esa foto. Prueba con otra.',
}

// Reduce la foto antes de enviarla. Al dibujarla de nuevo se pierden sus datos ocultos,
// como el lugar donde se hizo.
export async function shrink(file: Blob, side = 1024): Promise<string> {
  const picture = await createImageBitmap(file)
  const scale = Math.min(1, side / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)
  const context = canvas.getContext('2d')!
  context.fillStyle = '#fff' // el JPEG no tiene transparencia
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  return canvas.toDataURL('image/jpeg', 0.82)
}

// Devuelve lo que ha visto en el plato. Si algo falla, lanza un error con el texto para mostrar.
export async function recognizeMeal(file: Blob, known: FoodItem[]): Promise<Portion[]> {
  let image: string
  try {
    image = await shrink(file)
  } catch {
    throw new Error(messages.image)
  }

  const { data, error } = await supabase.functions.invoke<Answer>('recognize-meal', {
    body: { image, foods: known.filter(({ kind }) => kind !== 'supplement').map(({ name }) => name) },
  })
  if (error || !data) {
    const body = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null
    throw new Error(messages[body?.error] ?? 'No he podido mirar la foto. Comprueba tu conexión y prueba otra vez.')
  }

  return data.items.map((item, i) => {
    // Si está en la base de alimentos, sus valores son más fiables que los de la IA.
    const match = known.find(({ name }) => name === item.match)
    if (match) return { id: i, food: match, grams: item.grams, estimated: false }
    const { name, grams, calories, protein, carbs, fat } = item
    const food: FoodItem = {
      id: `photo-${i}`, name, kind: 'food', unit: 'g', calories, protein, carbs, fat,
      serving: 'ración', servingGrams: grams, words: '', mine: false,
    }
    return { id: i, food, grams, estimated: true }
  })
}
