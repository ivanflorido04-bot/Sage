import { onBeforeUnmount, ref } from 'vue'

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Un valor que se mueve como si tirara de él un muelle. A diferencia de una
// animación normal, se puede interrumpir en cualquier momento: conserva la
// velocidad que llevaba, y por eso no se notan los cortes.
export function useSpring(initial: number, { stiffness = 260, damping = 28 } = {}) {
  const value = ref(initial)
  let target = initial
  let velocity = 0 // unidades por segundo
  let frame = 0
  let last = 0

  function tick(now: number) {
    // Pasos pequeños y fijos para que el muelle sea estable en móviles lentos.
    let time = Math.min(0.064, (now - last) / 1000)
    last = now
    while (time > 0) {
      const dt = Math.min(time, 0.004)
      velocity += (stiffness * (target - value.value) - damping * velocity) * dt
      value.value += velocity * dt
      time -= dt
    }
    if (Math.abs(velocity) < 0.01 && Math.abs(target - value.value) < 0.002) {
      value.value = target
      velocity = 0
      frame = 0
    } else {
      frame = requestAnimationFrame(tick)
    }
  }

  // Ir hacia un valor, si se quiere con un empujón inicial (el del dedo al soltar).
  function to(newTarget: number, push?: number) {
    target = newTarget
    if (push !== undefined) velocity = push
    if (reducedMotion()) return set(newTarget)
    if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }

  // Colocar el valor al instante, por ejemplo mientras el dedo arrastra.
  function set(newValue: number) {
    cancelAnimationFrame(frame)
    frame = 0
    velocity = 0
    target = value.value = newValue
  }

  onBeforeUnmount(() => cancelAnimationFrame(frame))
  return { value, to, set, speed: () => velocity }
}
