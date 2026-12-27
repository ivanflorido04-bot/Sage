<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import FoodIcon from './FoodIcon.vue'
import { foodPhoto, type Food } from '@/lib/foods'
import { questions } from '@/lib/quiz'
import { reducedMotion } from '@/lib/useSpring'

const props = defineProps<{ served: number }>()

const svg = useTemplateRef('svg')
const served = computed(() => questions.slice(0, props.served))
const progress = computed(() => (props.served / questions.length) * 100)

// Los ingredientes que van por el aire: en el plato todavía no se ven.
const flights = ref<{ id: number; food: Food }[]>([])
const isFlying = (food: Food) => flights.value.some((flight) => flight.food === food)
let lastId = 0

// Lanza un ingrediente desde donde has tocado hasta su sitio en el plato.
async function fly(food: Food, from: { x: number; y: number }) {
  if (reducedMotion()) return
  const id = ++lastId
  flights.value.push({ id, food })
  await nextTick()

  const target = svg.value?.querySelector(`[data-food="${food}"]`)
  const outer = document.getElementById(`flight-${id}`)
  const box = target?.getBoundingClientRect()
  if (!outer || !box?.width) return land(id)

  const size = (svg.value!.clientWidth / 200) * 40
  const x = box.x + box.width / 2 - size / 2
  const y = box.y + box.height / 2 - size / 2
  outer.style.width = `${size}px`

  // X e Y se mueven con ritmos distintos: así el camino sale curvo, como al lanzar algo.
  const duration = 640
  outer.animate([{ transform: `translateX(${from.x - size / 2}px)` }, { transform: `translateX(${x}px)` }], {
    duration, easing: 'cubic-bezier(0.45, 0, 0.35, 1)', fill: 'both',
  })
  await outer.firstElementChild!.animate(
    [
      { transform: `translateY(${from.y - size / 2}px) scale(0.4) rotate(-50deg)`, opacity: 0 },
      { opacity: 1, offset: 0.15 },
      { transform: `translateY(${y - 34}px) scale(1.9) rotate(-8deg)`, offset: 0.68, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
      { transform: `translateY(${y}px) scale(1)`, opacity: 1 },
    ],
    { duration, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'both' },
  ).finished.catch(() => {})
  land(id)
  // Al caer, el ingrediente se aplasta un poco y el plato lo nota.
  target?.firstElementChild?.animate([{ transform: 'scale(1.18, 0.82)' }, { transform: 'none' }], { duration: 520, easing: spring() })
  svg.value?.animate([{ transform: 'scale(0.975)' }, { transform: 'none' }], { duration: 520, easing: spring() })
}

function land(id: number) {
  flights.value = flights.value.filter((flight) => flight.id !== id)
}

const spring = () => getComputedStyle(document.documentElement).getPropertyValue('--spring-pop').trim() || 'ease-out'

// Al terminar, una ola recorre los ingredientes.
function celebrate() {
  if (reducedMotion()) return
  svg.value?.querySelectorAll('[data-food] > g').forEach((food, i) => {
    food.animate([{ transform: 'none' }, { transform: 'translateY(-7px) scale(1.16) rotate(8deg)' }, { transform: 'none' }], {
      duration: 620, delay: 480 + i * 45, easing: 'cubic-bezier(0.35, 0, 0.25, 1)',
    })
  })
}

defineExpose({ fly, celebrate })
</script>

<template>
  <div class="quiz-plate" aria-hidden="true">
    <svg ref="svg" viewBox="-100 -100 200 200" class="block w-full overflow-visible">
      <g fill="none" stroke="#c9e265" stroke-width="9">
        <circle r="93" stroke-opacity=".18" />
        <circle
          class="rim" r="93" pathLength="100" stroke-linecap="round" transform="rotate(-90)"
          :style="{ strokeDasharray: `${progress} 100`, opacity: progress ? 1 : 0 }"
        />
      </g>
      <circle r="82" fill="#f3f4ea" />
      <circle r="66" fill="#fbfcf6" stroke="#dfe3d3" stroke-width="1.5" />
      <TransitionGroup name="food" tag="g">
        <g v-for="{ food, place } in served" :key="food" :data-food="food" :transform="`translate(${place[0]} ${place[1]})`">
          <g class="piece" :style="{ visibility: isFlying(food) ? 'hidden' : 'visible' }">
            <image :href="foodPhoto(food)" x="-20" y="-20" width="40" height="40" />
          </g>
        </g>
      </TransitionGroup>
    </svg>
    <Teleport to="body">
      <div v-for="flight in flights" :id="`flight-${flight.id}`" :key="flight.id" class="flight">
        <FoodIcon :food="flight.food" class="block w-full" />
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.rim {
  transition:
    stroke-dasharray 1100ms var(--spring),
    opacity 200ms;
}
.piece {
  transform-box: fill-box;
  transform-origin: center;
}
.food-leave-active .piece {
  transition:
    transform 260ms ease-in,
    opacity 200ms ease-in;
}
.food-leave-to .piece {
  opacity: 0;
  transform: scale(0.3) rotate(30deg);
}
.flight {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 20;
  pointer-events: none;
  will-change: transform;
}
@media (prefers-reduced-motion: reduce) {
  .rim,
  .food-leave-active .piece {
    transition: none;
  }
}
</style>
