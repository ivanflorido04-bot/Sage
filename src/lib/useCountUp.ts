import { onBeforeUnmount, ref, watch } from 'vue'

// Devuelve un número que "corre" hasta su nuevo valor en vez de saltar.
export function useCountUp(source: () => number, duration = 700) {
  const shown = ref(0)
  let frame = 0

  watch(
    source,
    (target) => {
      cancelAnimationFrame(frame)
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        shown.value = target
        return
      }
      const from = shown.value
      let start: number | undefined
      const tick = (now: number) => {
        start ??= now
        const t = Math.min(1, (now - start) / duration)
        shown.value = Math.round(from + (target - from) * (1 - (1 - t) ** 3))
        if (t < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    },
    { immediate: true },
  )

  onBeforeUnmount(() => cancelAnimationFrame(frame))
  return shown
}
