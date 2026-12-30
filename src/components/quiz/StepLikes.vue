<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import FoodIcon from './FoodIcon.vue'
import { tastesFor } from '@/lib/quiz'
import { useDrag } from '@/lib/useDrag'
import { reducedMotion } from '@/lib/look'
import { useSpring } from '@/lib/useSpring'
import { useQuizStore } from '@/stores/quiz'

const emit = defineEmits<{ picked: [] }>()
const quiz = useQuizStore()

const cards = tastesFor(quiz.answers)
const current = ref(0)
const elements = useTemplateRef<HTMLElement[]>('elements')
const x = useSpring(0, { stiffness: 320, damping: 26 })
let origin = 0

quiz.answers.likes = []

// Las cartas de detrás crecen a medida que apartas la de delante.
const lift = computed(() => Math.min(1, Math.abs(x.value.value) / 160))
const opinion = computed(() => Math.max(-1, Math.min(1, x.value.value / 90)))

function style(index: number) {
  const depth = index - current.value
  if (depth < 0) return { pointerEvents: 'none' as const }
  if (depth === 0) return { transform: `translateX(${x.value.value}px) rotate(${x.value.value / 16}deg)`, zIndex: 10 }
  const behind = depth - lift.value
  return { transform: `translateY(${behind * 11}px) scale(${1 - behind * 0.06})`, opacity: depth > 2 ? 0 : 1 - behind * 0.35, zIndex: 10 - depth }
}

const drag = useDrag({
  start: () => {
    origin = x.value.value
    x.set(origin)
  },
  move: (distance) => x.set(origin + distance),
  end(distance, velocity) {
    // Cuenta hacia dónde iba, no solo dónde estaba: basta un gesto corto y rápido.
    const landing = origin + distance + velocity * 0.18
    if (Math.abs(landing) > 110) decide(landing > 0, velocity)
    else x.to(0, velocity)
  },
})

function decide(likes: boolean, velocity = 0) {
  const card = cards[current.value]
  if (!card) return
  if (likes) quiz.answers.likes.push(card.id)

  const element = elements.value?.[current.value]
  const side = likes ? 1 : -1
  if (element && !reducedMotion()) {
    const from = x.value.value
    const distance = window.innerWidth * 0.5 + 220
    const duration = Math.max(220, Math.min(480, (distance / Math.max(Math.abs(velocity), 700)) * 1000))
    element.animate(
      [
        { transform: `translateX(${from}px) rotate(${from / 16}deg)`, opacity: 1 },
        { transform: `translateX(${side * distance}px) rotate(${side * 28}deg)`, opacity: 0 },
      ],
      { duration, easing: velocity ? 'cubic-bezier(0.2, 0.6, 0.5, 1)' : 'cubic-bezier(0.5, 0, 0.6, 1)', fill: 'forwards' },
    )
  }
  current.value++
  // La siguiente ya estaba subiendo: sigue desde ahí hasta su sitio.
  x.set(0)
  if (current.value === cards.length) setTimeout(() => emit('picked'), reducedMotion() ? 0 : 200)
}
</script>

<template>
  <div>
    <div class="item relative mx-auto h-[clamp(11rem,31dvh,17rem)] max-w-62">
      <template v-for="(card, i) in cards" :key="card.id">
        <div
          v-if="i >= current - 1" ref="elements" class="card" :class="{ settled: i > current }"
          :style="style(i)" v-bind="i === current ? drag : {}"
        >
          <FoodIcon :food="card.id" class="pointer-events-none w-[min(8rem,17dvh)]" />
          {{ card.label }}
          <template v-if="i === current">
            <span class="stamp right-4 bg-leaf text-white" :style="{ opacity: opinion, scale: 0.7 + opinion * 0.3 }">Sí</span>
            <span class="stamp left-4 bg-ink text-white" :style="{ opacity: -opinion, scale: 0.7 - opinion * 0.3 }">No</span>
          </template>
        </div>
      </template>
    </div>
    <div class="item mt-7 flex justify-center gap-3" style="--i: 2">
      <button type="button" class="glass-button h-13 rounded-full px-6 font-bold" @click="decide(false)">No, gracias</button>
      <button type="button" class="glass-button glass-lime h-13 rounded-full px-6 font-bold" @click="decide(true)">Me gusta</button>
    </div>
    <p class="sr-only" aria-live="polite">{{ cards[current]?.label }}</p>
  </div>
</template>

<style scoped>
.card {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 6px;
  border-radius: 28px;
  background: #f3f4ea;
  color: var(--color-ink);
  font-size: 1.25rem;
  font-weight: 700;
  cursor: grab;
  touch-action: pan-y;
  user-select: none;
}
.stamp {
  position: absolute;
  top: 1rem;
  padding: 0.2rem 0.9rem;
  border-radius: 99px;
  font-size: 1rem;
}
@media (prefers-reduced-motion: no-preference) {
  .settled {
    transition:
      transform 380ms var(--spring),
      opacity 250ms;
  }
}
</style>
