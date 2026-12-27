import { onBeforeUnmount, shallowRef, triggerRef } from 'vue'
import type { Food } from './foods'
import { reducedMotion } from './useSpring'

export interface Piece {
  id: number
  food: Food
  size: number // radio con el que choca
  x: number
  y: number
  vx: number
  vy: number
  angle: number // en grados
  leaving: boolean
  opacity: number
}

const GRAVITY = 620
const FLOOR = 91
const RIM = 60

// Lo que hay de sitio a cada lado del centro según la altura. Por encima del
// borde se estrecha: la comida se amontona en el medio y nunca se sale.
const room = (y: number) => (y > RIM ? 61 - (y - RIM) * 0.24 : 61 - (RIM - y) * 0.6)

// Una física pequeña: cada alimento es una bola que cae, choca y rueda.
export function useBasket(foods: readonly { food: Food; size: number }[]) {
  // shallowRef: Vue solo mira la lista, no cada número de dentro. Avisamos nosotros una
  // vez por fotograma con triggerRef, y así no se entera de los miles de cambios pequeños.
  const pieces = shallowRef<Piece[]>([])
  let wanted = 0
  let wait = 0 // segundos hasta soltar el siguiente
  let frame = 0
  let last = 0
  let calm = 0 // segundos que lleva todo quieto
  let nextId = 0

  const missing = () => wanted - pieces.value.filter((piece) => !piece.leaving).length

  // Suelta un alimento justo encima de la cesta, si falta alguno.
  function drop() {
    // Esperamos a que el anterior haya bajado, para que no choquen en el aire.
    if (missing() <= 0 || pieces.value.some((piece) => !piece.leaving && piece.y < 16)) return false
    const i = wanted - missing()
    const { food, size } = foods[i]!
    pieces.value.push({
      id: nextId++, food, size, x: 100 + ((i * 37) % 64) - 32, y: -6, vx: 0, vy: 40,
      angle: ((i * 67) % 70) - 35, leaving: false, opacity: 0,
    })
    return true
  }

  // Avanza un instante y devuelve la velocidad de lo que más se mueve.
  function step(dt: number) {
    const all = pieces.value
    let fastest = 0
    for (const piece of all) {
      if (piece.leaving) {
        // Sale hacia arriba, como cuando lo coges con la mano.
        piece.vy -= 900 * dt
        piece.y += piece.vy * dt
        piece.opacity -= dt * 3.6
        fastest = 99
        continue
      }
      piece.opacity = Math.min(1, piece.opacity + dt * 9)
      piece.vy += GRAVITY * dt
      piece.vx *= 1 - 1.6 * dt
    }

    const before = all.map(({ x, y }) => ({ x, y }))
    for (const piece of all) {
      if (piece.leaving) continue
      piece.x += piece.vx * dt
      piece.y += piece.vy * dt
    }
    // Varias pasadas: separar a dos puede empujar a un tercero.
    for (let pass = 0; pass < 6; pass++) {
      for (let i = 0; i < all.length; i++) {
        const a = all[i]!
        if (a.leaving) continue
        for (let j = i + 1; j < all.length; j++) {
          const b = all[j]!
          if (b.leaving) continue
          const dx = b.x - a.x || 0.01
          const dy = b.y - a.y
          const distance = Math.hypot(dx, dy)
          const overlap = a.size + b.size - distance
          if (overlap <= 0) continue
          const push = (overlap / distance) * 0.5
          a.x -= dx * push
          a.y -= dy * push
          b.x += dx * push
          b.y += dy * push
        }
        a.y = Math.min(a.y, FLOOR - a.size)
        const limit = Math.max(4, room(a.y) - a.size)
        a.x = Math.max(100 - limit, Math.min(100 + limit, a.x))
      }
    }
    // La velocidad sale de lo que se ha movido de verdad: al chocar, se frena sola.
    all.forEach((piece, i) => {
      if (piece.leaving) return
      const vx = (piece.x - before[i]!.x) / dt
      const vy = (piece.y - before[i]!.y) / dt
      const hit = piece.vy - vy
      piece.vx = vx * 0.985
      // Si cae fuerte rebota un poco, pero nunca sale disparado.
      piece.vy = Math.max(-55, hit > 70 ? -hit * 0.2 : vy)
      piece.angle += ((vx * dt) / piece.size) * 38
      fastest = Math.max(fastest, Math.hypot(vx, vy))
    })
    return fastest
  }

  function tick(now: number) {
    const time = Math.min(0.04, (now - last) / 1000)
    last = now
    wait -= time
    if (wait <= 0 && drop()) wait = 0.085
    let fastest = 0
    const steps = Math.max(1, Math.ceil(time / 0.006))
    for (let i = 0; i < steps; i++) fastest = Math.max(fastest, step(time / steps || 0.001))
    if (pieces.value.some((piece) => piece.opacity <= 0 && piece.leaving)) {
      pieces.value = pieces.value.filter((piece) => !piece.leaving || piece.opacity > 0)
    }
    triggerRef(pieces)
    calm = fastest < 5 && missing() <= 0 ? calm + time : 0
    frame = calm > 0.25 ? 0 : requestAnimationFrame(tick)
  }

  function wake() {
    calm = 0
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }

  // Deja en la cesta los primeros `count` alimentos: suelta los que falten, de uno en uno, y saca los que sobren.
  function fill(count: number) {
    wanted = count
    for (const piece of pieces.value.filter((piece) => !piece.leaving).slice(count)) {
      piece.leaving = true
      piece.vy = -60
    }
    if (!reducedMotion()) return wake()
    // Sin movimiento: calculamos la caída entera y enseñamos solo el final.
    pieces.value = pieces.value.filter((piece) => !piece.leaving)
    while (missing() > 0) {
      drop()
      for (let i = 0; i < 60; i++) step(0.006)
    }
    for (let i = 0; i < 300; i++) step(0.006)
    triggerRef(pieces)
  }

  onBeforeUnmount(() => cancelAnimationFrame(frame))
  return { pieces, fill }
}
