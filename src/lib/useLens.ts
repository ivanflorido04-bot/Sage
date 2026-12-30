import { computed, ref, watch } from 'vue'
import { useSpring } from './useSpring'

// La lupa de cristal que marca la opción elegida. La puedes arrastrar por encima de las demás.
// `x` se mide en opciones: 0 es la primera, 1.5 está entre la segunda y la tercera.
// Con varias filas también se mueve en vertical, y entonces `y` es la fila.
export function useLens(count: () => number, selected: () => number, pick: (index: number) => void, rows = 1) {
  const columns = () => Math.ceil(count() / rows)
  const first = Math.max(0, selected())
  const feel = { stiffness: 320, damping: 27 }
  const { value: x, to: toX, speed: speedX } = useSpring(first % columns(), feel)
  const { value: y, to: toY, speed: speedY } = useSpring(Math.floor(first / columns()), feel)
  const held = ref(false)
  let start: { pointer: number; x: number; y: number } | null = null
  let moved = false

  function to(index: number) {
    toX(index % columns())
    toY(Math.floor(index / columns()))
  }
  watch(selected, (index) => index >= 0 && !held.value && to(index))

  const limit = (value: number, size: number) => Math.max(0, Math.min(size - 1, value))
  const over = computed(() => Math.min(count() - 1, Math.round(limit(y.value, rows)) * columns() + Math.round(limit(x.value, columns())))) // la opción que queda debajo

  // En los extremos se resiste.
  const resist = (wanted: number, size: number) => limit(wanted, size) + (wanted - limit(wanted, size)) * 0.18

  const handlers = {
    onPointerdown(event: PointerEvent) {
      if (!event.isPrimary || event.button) return
      start = { pointer: event.pointerId, x: event.clientX, y: event.clientY }
      moved = false
    },
    onPointermove(event: PointerEvent) {
      if (!start || event.pointerId !== start.pointer) return
      const box = event.currentTarget as HTMLElement
      if (!moved) {
        if (Math.hypot(event.clientX - start.x, rows > 1 ? event.clientY - start.y : 0) < 6) return
        moved = held.value = true
        // Desde aquí el dedo manda, aunque se salga de la barra.
        box.setPointerCapture(event.pointerId)
      }
      const { left, top, width, height } = box.getBoundingClientRect()
      toX(resist(((event.clientX - left) / width) * columns() - 0.5, columns()))
      if (rows > 1) toY(resist(((event.clientY - top) / height) * rows - 0.5, rows))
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
    const move = `translate(${x.value * 100}%, ${y.value * 100}%)`
    const stretch = (speed: number) => Math.min(0.28, Math.abs(speed) * 0.018)
    const [along, down] = [stretch(speedX()), stretch(speedY())]
    const size = held.value ? 1.1 : 1
    return {
      width: `${100 / columns()}%`,
      height: `${100 / rows}%`,
      transform: `${move} scale(${size + along - down * 0.45}, ${size + down - along * 0.45})`,
    }
  })

  return { held, over, handlers, style }
}
