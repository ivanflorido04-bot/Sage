<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import GlassDrop from './GlassDrop.vue'
import { useSpring } from '@/lib/useSpring'

// Un interruptor como los de iOS: se toca o se arrastra. Por debajo es una casilla normal,
// así que funciona con teclado y lector de pantalla.
const on = defineModel<boolean>({ required: true })
defineProps<{ label: string; hint?: string }>()

// 0 es apagado y 1 encendido. El color se vierte detrás de la gota.
const { value: x, to, speed } = useSpring(on.value ? 1 : 0, { stiffness: 300, damping: 25 })
const held = ref(false)
let start: { pointer: number; x: number; from: number } | null = null
let moved = false
let timer = 0

const TRAVEL = 20 // píxeles que recorre la gota
const limit = (value: number) => Math.max(0, Math.min(1, value))

// Al cambiar, la gota cruza siendo cristal y se vuelve blanca al llegar.
function glow() {
  held.value = true
  clearTimeout(timer)
  timer = window.setTimeout(() => !start && (held.value = false), 260)
}
watch(on, (value) => {
  to(value ? 1 : 0)
  glow()
})
onBeforeUnmount(() => clearTimeout(timer))

const handlers = {
  onPointerdown(event: PointerEvent) {
    if (!event.isPrimary || event.button) return
    start = { pointer: event.pointerId, x: event.clientX, from: x.value }
    moved = false
    held.value = true
  },
  onPointermove(event: PointerEvent) {
    if (!start || event.pointerId !== start.pointer) return
    const distance = event.clientX - start.x
    if (!moved) {
      if (Math.abs(distance) < 5) return
      moved = true
      ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
    }
    const wanted = start.from + distance / TRAVEL
    to(limit(wanted) + (wanted - limit(wanted)) * 0.12) // en los extremos se resiste
  },
  onPointerup: release,
  onPointercancel: release,
  onPointerleave: (event: PointerEvent) => !moved && release(event),
  // Al soltar tras arrastrar, el navegador manda también un clic. Ese no cuenta.
  onClickCapture(event: MouseEvent) {
    if (!moved) return
    moved = false
    event.preventDefault()
    event.stopPropagation()
  },
}

function release(event: PointerEvent) {
  if (!start) return
  start = null
  glow()
  if (!moved) return
  setTimeout(() => (moved = false), 50)
  const chosen = event.type === 'pointercancel' ? on.value : x.value > 0.5
  to(chosen ? 1 : 0)
  on.value = chosen
}

const left = computed(() => `${20 + x.value * TRAVEL}px`)
const flow = computed(() => ({ width: `${28 + limit(x.value) * 32}px`, opacity: limit(x.value * 3) }))
const pace = computed(() => (x.value, speed() * 0.6)) // leer `x` hace que se recalcule en cada fotograma
</script>

<template>
  <label class="flex cursor-pointer items-center justify-between gap-4 py-2.5">
    <span class="min-w-0 break-words">
      <span class="font-semibold">{{ label }}</span>
      <span v-if="hint" class="block text-sm text-mist">{{ hint }}</span>
    </span>
    <span class="switch" v-bind="handlers">
      <input v-model="on" type="checkbox" role="switch" />
      <span class="track"><span class="flow" :style="flow" /></span>
      <GlassDrop :left="left" :held="held" :speed="pace" />
    </span>
  </label>
</template>

<style scoped>
.switch {
  position: relative;
  flex: none;
  width: 60px;
  height: 28px;
  touch-action: pan-y;
  user-select: none;
}
input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: pointer;
  opacity: 0;
}
.track {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 14px;
  background: rgb(255 255 255 / 0.17);
  box-shadow: inset 0 1px 4px rgb(0 0 0 / 0.25);
  pointer-events: none;
}
.flow {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: inherit;
  background: var(--color-lime);
}
input:focus-visible + .track {
  outline: 2px solid var(--color-lime);
  outline-offset: 3px;
}
</style>
