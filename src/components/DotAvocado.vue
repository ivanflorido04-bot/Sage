<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue'

const props = defineProps<{ animated?: boolean }>()

const canvas = useTemplateRef('canvas')
const SIZE = 600
const DURATION = 1000 // milisegundos que tarda en formarse
let frame = 0

interface Dot {
  x: number
  y: number
  radius: number
  color: string
  delay: number // 0 = aparece al principio, 1 = al final
}

// Recorremos una cuadrícula y en cada punto decidimos: ¿piel, pulpa, hueso o nada?
function createDots(): Dot[] {
  const dots: Dot[] = []
  const step = 13
  const tilt = 0.3

  for (let px = step; px < SIZE; px += step) {
    for (let py = step; py < SIZE; py += step) {
      const dx = (px - SIZE / 2) / 285
      const dy = (py - SIZE / 2) / 285
      const x = dx * Math.cos(tilt) + dy * Math.sin(tilt)
      const y = -dx * Math.sin(tilt) + dy * Math.cos(tilt)

      const halfWidth = 0.6 + 0.2 * y // más estrecho arriba, más ancho abajo
      const edge = Math.hypot(x / halfWidth, y) // 0 en el centro, 1 en el borde
      const stone = Math.hypot(x, y - 0.32) / 0.31
      if (edge > 1) continue

      let color = '#c9e265'
      let radius = 5.2 - 1.6 * Math.abs(x + 0.25)
      if (stone < 1) {
        color = '#f2a65a'
        radius = 5.2 - 3 * Math.hypot(x + 0.1, y - 0.22)
      } else if (edge > 0.88) {
        color = '#3f9a63'
        radius = 4.6
      }
      // Cuanto más lejos del hueso, más tarde aparece.
      dots.push({ x: px, y: py, radius, color, delay: Math.hypot(x, y - 0.32) / 1.35 })
    }
  }
  return dots
}

// progress va de 0 (nada) a 1 (aguacate completo).
function draw(ctx: CanvasRenderingContext2D, dots: Dot[], progress: number) {
  ctx.clearRect(0, 0, SIZE, SIZE)
  for (const dot of dots) {
    const t = Math.min(1, Math.max(0, (progress - dot.delay * 0.6) / 0.4))
    if (t === 0) continue
    ctx.fillStyle = dot.color
    ctx.beginPath()
    ctx.arc(dot.x, dot.y, dot.radius * (1 - (1 - t) ** 3), 0, Math.PI * 2)
    ctx.fill()
  }
}

// onMounted espera a que el <canvas> exista en la página para poder dibujar en él.
onMounted(() => {
  const ctx = canvas.value?.getContext('2d')
  if (!ctx) return
  const dots = createDots()

  // En ordenador está oculto, así que no gastamos energía en animarlo.
  const visible = canvas.value!.offsetParent !== null
  if (!props.animated || !visible) {
    draw(ctx, dots, 1)
    return
  }

  let start: number | undefined
  const tick = (now: number) => {
    start ??= now
    const progress = Math.min(1, (now - start) / DURATION)
    draw(ctx, dots, progress)
    if (progress < 1) frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
})

// Si cambias de pantalla a mitad, paramos la animación.
onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>

<template>
  <canvas ref="canvas" :width="SIZE" :height="SIZE" aria-hidden="true" />
</template>
