import { reactive, watch } from 'vue'

// Cómo quieres ver la app. Se guarda en este dispositivo, no en tu cuenta:
// el móvil y el ordenador pueden ir distintos.
const KEY = 'look'
const start = { clarity: 50, motion: true, mascot: true, vibrate: false }

function saved(): Partial<typeof start> {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    // Solo nos quedamos con lo que tiene el tipo que esperamos.
    return Object.fromEntries(Object.entries(value ?? {}).filter(([key, item]) => typeof item === typeof start[key as keyof typeof start]))
  } catch {
    return {}
  }
}

export const look = reactive({ ...start, ...saved() })

// Pasa tus preferencias al CSS (src/assets/look.css y glass.css). Con 50, el cristal es el de siempre.
function apply() {
  const root = document.documentElement
  const opaque = Math.max(0, 1 - look.clarity / 50) // de 0 a 1, cuanto más opaco
  const clear = Math.max(0, look.clarity / 50 - 1) // de 0 a 1, cuanto más claro
  root.style.setProperty('--glass-veil', String(opaque * 0.9))
  root.style.setProperty('--glass-sheet', String(0.62 + opaque * 0.36 - clear * 0.2))
  root.style.setProperty('--glass-blur', String(1 + opaque * 0.6 - clear * 0.5))
  root.classList.toggle('no-motion', !look.motion)
  root.classList.toggle('still-mascot', !look.mascot)
}

// Se llama una vez, antes de pintar la app.
export function startLook() {
  apply()
  watch(look, () => {
    apply()
    localStorage.setItem(KEY, JSON.stringify(look))
  })
  document.addEventListener(
    'click',
    (event) => {
      if (look.vibrate && (event.target as Element).closest('button, a, label')) navigator.vibrate?.(9)
    },
    { capture: true, passive: true },
  )
}

// Sin animaciones, porque lo pide el dispositivo o porque lo has elegido en Ajustes.
export const reducedMotion = () => !look.motion || window.matchMedia('(prefers-reduced-motion: reduce)').matches
