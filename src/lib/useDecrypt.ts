import { onBeforeUnmount, ref } from 'vue'

const SYMBOLS = '#$%&*+=?@/<>{}ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const MIXING = 3 // cuántas letras se ven "desencriptándose" a la vez

const randomSymbol = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]!

// Un "composable": una función que guarda estado y lógica de Vue para poder reutilizarla.
export function useDecrypt() {
  // El texto que se ve durante la animación, o null si no hay ninguna en marcha.
  const display = ref<string | null>(null)
  let frame = 0
  let amount = 0 // cuánto texto se ve: 0 = todo puntos, 1 = todo letras

  function stop() {
    cancelAnimationFrame(frame)
    display.value = null
  }

  // reveal = true: de puntos a texto, de izquierda a derecha. false: al revés.
  function play(text: string, reveal: boolean, onEnd: () => void) {
    // Si se pulsa a mitad, seguimos desde donde estaba en vez de dar un salto.
    const from = display.value !== null ? amount : reveal ? 0 : 1
    const to = reveal ? 1 : 0
    stop()
    const letters = [...text]
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!letters.length || reduced) return onEnd()

    const duration = Math.min(800, 300 + letters.length * 35) * Math.abs(to - from)
    let start: number | undefined
    let lastChange = -Infinity

    const tick = (now: number) => {
      start ??= now
      const progress = duration ? Math.min(1, (now - start) / duration) : 1
      amount = from + (to - from) * progress
      if (progress === 1) {
        stop()
        onEnd()
        return
      }
      // Cambiamos los símbolos cada 40 ms: más rápido solo se vería parpadeo.
      if (now - lastChange >= 40) {
        lastChange = now
        // La frontera recorre el texto. A su izquierda, letras. A su derecha, puntos.
        const border = Math.round(amount * (letters.length + MIXING)) - MIXING
        display.value = letters
          .map((letter, i) => (i < border ? letter : i < border + MIXING ? randomSymbol() : '•'))
          .join('')
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }

  onBeforeUnmount(stop)
  return { display, play, stop }
}
