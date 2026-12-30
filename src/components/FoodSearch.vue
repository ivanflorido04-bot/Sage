<script setup lang="ts">
import { computed, reactive, ref, useTemplateRef, watch } from 'vue'
import DishIcon from './DishIcon.vue'
import GlassTabs from './GlassTabs.vue'
import { formatNumber } from '@/lib/meals'
import { formatDecimal, portion, searchFoods, type FoodItem } from '@/lib/nutrition'
import { useDiaryStore } from '@/stores/diary'
import { useFoodsStore } from '@/stores/foods'

defineEmits<{ pick: [food: FoodItem]; create: [name: string]; dish: [name: string]; photo: []; voice: []; manual: [name: string] }>()

// `addNow` apunta un favorito sin pasar por la pantalla de la cantidad.
// Con `swapping` solo se elige un alimento, para cambiar otro. `similar` son los que más se le parecen.
const props = defineProps<{ place?: string; addNow?: (food: FoodItem, grams: number) => Promise<void>; swapping?: boolean; similar?: Row[] }>()

const store = useFoodsStore()
const diary = useDiaryStore()
const query = ref('')
const filter = ref('all')
const list = useTemplateRef('list')

const filters = [
  { id: 'all', label: 'Todos' },
  { id: 'dish', label: 'Platos' },
  { id: 'supplement', label: 'Suplem.' },
  { id: 'mine', label: 'Míos' },
]

const results = computed(() => {
  const foods = store.all.filter((food) => {
    if (filter.value === 'all') return true
    return filter.value === 'mine' ? food.mine : food.kind === filter.value
  })
  return searchFoods(foods, query.value)
})

interface Row {
  food: FoodItem
  grams: number
}
const usual = (food: FoodItem): Row => ({ food, grams: food.servingGrams })
const favorites = computed(() =>
  diary.favorites.flatMap(({ name, grams }): Row[] => {
    const food = store.byName(name)
    return food ? [{ food, grams }] : []
  }),
)

// Sin nada escrito, arriba van tus favoritos y lo último que has apuntado.
const groups = computed(() => {
  const everything = results.value.map(usual)
  const recent = store.recent.filter((food) => !favorites.value.some((row) => row.food === food))
  if (filter.value !== 'all' || query.value.trim() || !(favorites.value.length + recent.length + (props.similar?.length ?? 0))) return [{ title: '', rows: everything }]
  return [
    { title: 'Quizá era', rows: props.similar ?? [] },
    { title: 'Favoritos', rows: favorites.value },
    { title: 'Recientes', rows: recent.map(usual) },
    { title: 'Todos los alimentos', rows: everything },
  ].filter(({ rows }) => rows.length)
})

// Los favoritos se añaden de un toque, y la ventana sigue abierta por si quieres más.
const quick = reactive(new Map<string, 'saving' | 'done'>())
const failed = ref(false)
async function add({ food, grams }: Row) {
  if (quick.has(food.name)) return
  failed.value = false
  quick.set(food.name, 'saving')
  try {
    await props.addNow?.(food, grams)
    quick.set(food.name, 'done')
    setTimeout(() => quick.delete(food.name), 1600)
  } catch {
    quick.delete(food.name)
    failed.value = true
  }
}

watch([query, filter], () => list.value?.scrollTo(0, 0))
</script>

<template>
  <div>
    <div class="mb-3 flex gap-2">
      <input
        v-model="query" type="search" autofocus autocomplete="off" enterkeyhint="search"
        placeholder="Buscar" aria-label="Busca un alimento"
        class="h-12 w-full min-w-0 rounded-full border border-white/45 bg-white/8 px-4 text-base transition-colors placeholder:text-mist/80 hover:border-white/70 focus:outline-2 focus:outline-offset-0 focus:outline-lime"
      />
      <button v-if="!swapping" type="button" aria-label="Decirlo por voz" class="glass-button glass-lime grid size-12 shrink-0 place-items-center rounded-full" @click="$emit('voice')">
        <svg viewBox="0 0 24 24" class="size-6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="9" y="3.5" width="6" height="11" rx="3" />
          <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5" />
        </svg>
      </button>
      <button v-if="!swapping" type="button" aria-label="Hacer una foto" class="glass-button grid size-12 shrink-0 place-items-center rounded-full" @click="$emit('photo')">
        <svg viewBox="0 0 24 24" class="size-6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true">
          <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.3-2h6l1.3 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
          <circle cx="12" cy="12.8" r="3.4" />
        </svg>
      </button>
    </div>
    <GlassTabs v-model="filter" label="Qué buscar" :options="filters" />

    <div ref="list" class="list -mx-3 mt-3">
      <p v-if="store.failed" class="px-3 py-2 text-sm text-coral">No se han podido cargar tus alimentos. Los de la app sí están.</p>
      <template v-for="group in groups" :key="group.title">
        <h3 v-if="group.title" class="px-3 pt-3 pb-1 text-sm font-semibold text-mist">
          {{ group.title }}<span v-if="group.title === 'Favoritos' && !swapping" class="font-normal"> · con + van a {{ place }}</span>
        </h3>
        <p v-if="failed && group.title === 'Favoritos'" class="px-3 py-1 text-sm text-coral" role="alert">No se ha podido añadir. Comprueba tu conexión.</p>
        <ul>
          <li v-for="{ food, grams } in group.rows" :key="food.id" class="flex items-center">
            <button
              type="button" class="flex min-w-0 flex-1 items-center justify-between gap-4 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-white/6 active:bg-white/12"
              @click="$emit('pick', food)"
            >
              <DishIcon v-if="food.recipe" :id="food.recipe.icon" class="size-6 shrink-0 text-lime" />
              <span class="min-w-0 flex-1">
                <span class="block font-semibold break-words">{{ food.name }}</span>
                <span class="block text-sm text-mist">{{ grams === food.servingGrams ? `1 ${food.serving} · ` : '' }}{{ formatDecimal(grams) }} {{ food.unit }}</span>
              </span>
              <span class="shrink-0 text-mist tabular-nums">{{ formatNumber(portion(food, grams).calories) }} kcal</span>
            </button>
            <button
              v-if="group.title === 'Favoritos' && !swapping" type="button" class="quick glass-button mr-3 grid size-10 shrink-0 place-items-center rounded-full"
              :class="quick.get(food.name) === 'done' ? 'glass-lime' : 'text-lime'"
              :aria-label="quick.get(food.name) === 'done' ? `${food.name}, añadido` : `Añadir ${food.name} a ${place}`" @click="add({ food, grams })"
            >
              <svg viewBox="0 0 16 16" class="size-4" :class="{ 'opacity-40': quick.get(food.name) === 'saving' }" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path :d="quick.get(food.name) === 'done' ? 'm3 8.5 3.3 3.3L13 5' : 'M8 2v12M2 8h12'" />
              </svg>
            </button>
          </li>
        </ul>
      </template>
      <p v-if="!results.length" class="px-3 py-6 text-center text-pretty text-mist">
        {{ query.trim() ? `No encuentro «${query.trim()}». Puedes crearlo tú.` : 'Aquí verás los alimentos, platos y suplementos que crees.' }}
      </p>
    </div>

    <div class="mt-4 grid gap-3" :class="{ 'grid-cols-2': !swapping }">
      <button v-if="!swapping" type="button" class="glass-button h-12 rounded-full px-2 font-semibold" @click="$emit('manual', query.trim())">Solo calorías</button>
      <button v-if="filter === 'dish' && !swapping" type="button" class="glass-button glass-lime h-12 rounded-full px-2 font-semibold" @click="$emit('dish', query.trim())">Crear plato</button>
      <button v-else type="button" class="glass-button glass-lime h-12 rounded-full px-2 font-semibold" @click="$emit('create', query.trim())">Crear alimento</button>
    </div>
  </div>
</template>

<style scoped>
/* Siempre mide lo mismo: al escribir, la ventana no da saltos. */
.list {
  height: clamp(9rem, calc(100dvh - 21rem), 24rem);
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: rgb(255 255 255 / 0.25) transparent;
  mask: linear-gradient(transparent, #000 10px, #000 calc(100% - 22px), transparent);
}
</style>
