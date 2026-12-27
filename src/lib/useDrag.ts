interface DragHandlers {
  start?: () => void
  move: (distance: number) => void
  end: (distance: number, velocity: number) => void // velocidad en píxeles por segundo
}

// Arrastrar en horizontal con dedo o ratón, midiendo la velocidad al soltar.
export function useDrag({ start, move, end }: DragHandlers) {
  let origin: number | null = null
  let samples: { x: number; time: number }[] = []

  function finish(event: PointerEvent) {
    if (origin === null) return
    const distance = event.clientX - origin
    origin = null
    const recent = samples.filter((sample) => event.timeStamp - sample.time < 90)
    const first = recent[0]
    const elapsed = first ? event.timeStamp - first.time : 0
    const cancelled = event.type === 'pointercancel'
    end(cancelled ? 0 : distance, first && elapsed > 8 && !cancelled ? ((event.clientX - first.x) / elapsed) * 1000 : 0)
  }

  return {
    onPointerdown(event: PointerEvent) {
      if (!event.isPrimary) return
      origin = event.clientX
      samples = [{ x: event.clientX, time: event.timeStamp }]
      ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
      start?.()
    },
    onPointermove(event: PointerEvent) {
      if (origin === null) return
      samples.push({ x: event.clientX, time: event.timeStamp })
      if (samples.length > 12) samples.shift()
      move(event.clientX - origin)
    },
    onPointerup: finish,
    onPointercancel: finish,
  }
}
