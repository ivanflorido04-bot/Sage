// Fotos recortadas de los ingredientes (Unsplash). Todas son cuadradas y del mismo tamaño.
const photos = import.meta.glob<string>('@/assets/foods/*.webp', { eager: true, import: 'default' })

export type Food =
  | 'avocado' | 'tomato' | 'egg' | 'broccoli' | 'salmon' | 'lemon'
  | 'rice' | 'carrot' | 'lentils' | 'cucumber' | 'leaf'

export const foodPhoto = (food: Food) => photos[`/src/assets/foods/${food}.webp`]!

// Las pedimos por adelantado: así ninguna aparece a medias mientras vuela.
export function preloadFoods() {
  for (const source of Object.values(photos)) new Image().src = source
}
