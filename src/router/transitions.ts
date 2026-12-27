import { nextTick } from 'vue'
import type { Router } from 'vue-router'

// Qué animación toca según de dónde vienes y a dónde vas.
// Cada una está dibujada en src/assets/transitions.css.
const animations: Record<string, string> = {
  'login>register': 'expand',
  'register>login': 'expand',
  'login>forgot': 'push',
  'forgot>login': 'pop',
  'login>home': 'fade',
  'register>home': 'fade',
  'reset>home': 'fade',
  'home>login': 'fade',
  'register>quiz': 'fade',
  'login>quiz': 'fade',
  'home>quiz': 'plate',
  'quiz>home': 'plate',
}

// La animación en marcha, si hay alguna.
let current: ViewTransition | undefined

export function animateRoutes(router: Router) {
  router.beforeResolve((to, from) => {
    const animation = animations[`${String(from.name)}>${String(to.name)}`]
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Sin animación, o si el navegador no la admite, la página cambia al instante.
    if (!animation || reduced || !document.startViewTransition) return

    const root = document.documentElement
    root.dataset.animation = animation

    return new Promise<void>((showNewPage) => {
      // El navegador hace una "foto" de antes, cambiamos de página, hace otra
      // de después, y anima el paso de una a otra.
      const transition = document.startViewTransition(async () => {
        const changed = new Promise<void>((done) => {
          const stop = router.afterEach(() => {
            stop()
            done()
          })
        })
        showNewPage()
        await changed
        await nextTick()
      })
      const clean = () => {
        // Si ya ha empezado otra animación, no le quitamos la suya.
        if (current === transition) delete root.dataset.animation
      }
      current = transition
      transition.finished.then(clean, clean)
      transition.ready.catch(() => {}) // ocurre si otra animación la interrumpe
    })
  })
}
