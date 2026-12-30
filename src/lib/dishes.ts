import type { FoodInput } from '@/stores/foods'
import type { DishIconId, Portion } from './nutrition'

// Dibujos de línea de 24 × 24, para reconocer cada plato de un vistazo.
export const dishIcons: { id: DishIconId; label: string; path: string }[] = [
  { id: 'plate', label: 'Cubiertos', path: 'M7 3.5v17M4.5 3.5v4.2a2.5 2.5 0 0 0 5 0V3.5M17 20.5v-17c-2.2 1-3.5 3.7-3.5 7.2 0 1.8 1 2.8 3.5 2.8' },
  { id: 'bowl', label: 'Cuenco', path: 'M3.5 11.5h17a8.5 8.5 0 0 1-5.2 7.8v1.2H8.7v-1.2a8.5 8.5 0 0 1-5.2-7.8zM9.5 8.5c-1-1.3 1-2.2 0-3.8M14 8.5c-1-1.3 1-2.2 0-3.8' },
  { id: 'salad', label: 'Ensalada', path: 'M3.5 12.5h17a8.5 8 0 0 1-17 0zM6 12.5c-.8-3.5 1.2-6 4.3-6 .8 0 1.5.2 2.1.6M11.8 12.5c0-4.3 2.5-7.5 7-8 .5 3.6-.6 6.4-2.6 8M14.3 9.9l2-2.4' },
  { id: 'burger', label: 'Hamburguesa', path: 'M4 10.5C4 7 7.5 5 12 5s8 2 8 5.5zM3.5 14c1.4 0 1.4 1.2 2.8 1.2S7.7 14 9.2 14s1.4 1.2 2.8 1.2 1.4-1.2 2.8-1.2 1.4 1.2 2.9 1.2 1.4-1.2 2.8-1.2M4.5 18h15a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z' },
  { id: 'toast', label: 'Pan', path: 'M6 10.5A3.3 3.3 0 0 1 6.8 4h10.4a3.3 3.3 0 0 1 .8 6.5V18a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z' },
  { id: 'pot', label: 'Olla', path: 'M5 10.5h14V17a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 17zM2.8 13H5M19 13h2.2M4 7.5h16M10.5 4.8h3' },
  { id: 'egg', label: 'Huevo', path: 'M12 3.5c3.4 0 6 5 6 9.2a6 6 0 0 1-12 0c0-4.2 2.6-9.2 6-9.2zM9 13a3 3 0 0 0 2.4 2.9' },
  { id: 'fish', label: 'Pescado', path: 'M3.5 12c2.2-3.6 5.2-5.3 8.3-5.3 2.9 0 5 2 6.2 3.8l3-2.5v8l-3-2.5c-1.2 1.8-3.3 3.8-6.2 3.8-3.1 0-6.1-1.7-8.3-5.3zM8.3 11.2v.1' },
  { id: 'pizza', label: 'Pizza', path: 'M12 20.5 4 6.5c5-2.7 11-2.7 16 0zM5.4 9c4.2-1.9 9-1.9 13.2 0M10.3 12.3v.1M13.8 12v.1M12 15.8v.1' },
  { id: 'shake', label: 'Batido', path: 'M6.5 8h11l-1.2 11a1.7 1.7 0 0 1-1.7 1.5H9.4A1.7 1.7 0 0 1 7.7 19zM12 8l1.2-4.5h2.6M7 12.5h10' },
  { id: 'cup', label: 'Taza', path: 'M5 8.5h11v6a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 14.5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M8.8 5.5v-2M12.2 5.5v-2' },
  { id: 'fruit', label: 'Fruta', path: 'M12 8c-1.5-1.2-3-1.5-4.3-1C5.3 8 4.5 10.5 5 13.5c.5 3.3 2.5 6.5 4.7 6.5.9 0 1.4-.5 2.3-.5s1.4.5 2.3.5c2.2 0 4.2-3.2 4.7-6.5.5-3-.3-5.5-2.7-6.5-1.3-.5-2.8-.2-4.3 1zM12 8c0-2 .8-3.6 2.6-4.5' },
]

// Lo que pesa y aporta el plato entero.
export function dishTotal(portions: Portion[]) {
  const total = { grams: 0, calories: 0, protein: 0, carbs: 0, fat: 0 }
  for (const { food, grams } of portions) {
    total.grams += grams
    for (const key of ['calories', 'protein', 'carbs', 'fat'] as const) total[key] += (food[key] * grams) / 100
  }
  return total
}

// Pasa los ingredientes a un alimento más, con sus valores por 100 g.
export function dishInput(name: string, icon: DishIconId, servings: number, portions: Portion[]): FoodInput {
  const total = dishTotal(portions)
  const per100 = (value: number) => (value / total.grams) * 100
  return {
    name, kind: 'dish', unit: 'g', serving_grams: Math.round((total.grams / servings) * 10) / 10,
    calories: per100(total.calories), protein: per100(total.protein), carbs: per100(total.carbs), fat: per100(total.fat),
    // Copiamos los valores de cada ingrediente: si luego cambia o lo borras, el plato sigue igual.
    recipe: {
      icon, servings,
      ingredients: portions.map(({ food, grams }) => ({
        name: food.name, unit: food.unit, grams, calories: food.calories, protein: food.protein, carbs: food.carbs, fat: food.fat,
      })),
    },
  }
}
