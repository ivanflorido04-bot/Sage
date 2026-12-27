import { computed, ref, watch } from 'vue'
import { useSpring } from './useSpring'

// La lupa de cristal que marca la opción elegida. La puedes arrastrar por encima de las demás.
// `x` se mide en opciones: 0 es la primera, 1.5 está entre la segunda y la tercera.
export function useLens(count: () => number, selected: () => number, pick: (index: number) => void) {
  const { value: x, to, set, speed } = useSpring(Math.max(0, selected()), { stiffness: 320, damping: 27 })
  const held = ref(false)
  let start: { pointer: number; x: number; lens: number } | null = null
  let moved = false

  watch(selected, (index) => index >= 0 && !held.value && to(index))

  const limit = (value: number) => Math.max(0, Math.min(count() - 1, value))
  const over = computed(() => Math.round(limit(x.value))) // la opción que queda debajo

  const handlers = {
    onPointerdown(event: PointerEvent) {
      if (!event.isPrimary || event.button) return
      start = { pointer: event.pointerId, x: event.clientX, lens: x.value }
      moved = false
    },
    onPointermove(event: PointerEvent) {
      if (!start || event.pointerId !== start.pointer) return
      const box = event.currentTarget as HTMLElement
      if (!moved) {
        if (Math.abs(event.clientX - start.x) < 6) return
        moved = held.value = true
        // Desde aquí el dedo manda, aunque se salga de la barra.
        box.setPointerCapture(event.pointerId)
      }
      const { left, width } = box.getBoundingClientRect()
      const wanted = ((event.clientX - left) / width) * count() - 0.5
      const extra = wanted - limit(wanted)
      to(limit(wanted) + extra * 0.18) // en los extremos se resiste
    },
    onPointerup: release,
    onPointercancel: release,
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
    const cancelled = event.type === 'pointercancel'
    start = null
    if (!held.value) return
    held.value = false
    // Si el clic no llega, no dejamos bloqueado el siguiente toque.
    setTimeout(() => (moved = false), 50)
    const index = cancelled ? selected() : over.value
    to(index)
    if (index !== selected()) pick(index)
  }

  // Con velocidad se estira a lo largo y adelgaza, como una gota.
  const style = computed(() => {
    const stretch = Math.min(0.28, Math.abs(speed()) * 0.018) + x.value * 0
    const size = held.value ? 1.1 : 1
    return {
      width: `${100 / count()}%`,
      transform: `translateX(${x.value * 100}%) scale(${size + stretch}, ${size - stretch * 0.45})`,
    }
  })

  return { x, held, over, handlers, style, set }
}
