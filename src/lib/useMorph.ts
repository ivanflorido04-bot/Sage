import { onBeforeUnmount } from 'vue'
import { reducedMotion } from './useSpring'

// El último botón pulsado: de él nacen las ventanas.
let pressed: { element: HTMLElement; time: number } | null = null
document.addEventListener(
  'click',
  (event) => {
    const element = (event.target as Element).closest<HTMLElement>('button')
    pressed = element && { element, time: performance.now() }
  },
  true,
)

const spring = () => getComputedStyle(document.documentElement).getPropertyValue('--spring').trim()

// Convierte un botón en una ventana, y al cerrar la ventana vuelve a ser el botón.
export function useMorph(sheet: () => HTMLDialogElement | null, content: () => HTMLElement | null) {
  let origin: HTMLElement | null = null
  let animations: Animation[] = []

  // Medimos desde abajo: así, si sale el teclado del móvil, la ventana sube con él.
  function shape(element: HTMLElement) {
    const box = element.getBoundingClientRect()
    // Un botón redondo tiene un radio enorme: lo dejamos en el que se ve, para que el muelle no se pase.
    const radius = Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius), box.width / 2, box.height / 2)
    return {
      left: `${box.left}px`, bottom: `${document.documentElement.clientHeight - box.bottom}px`, width: `${box.width}px`, height: `${box.height}px`,
      top: 'auto', right: 'auto', margin: '0', borderRadius: `${radius}px`,
    }
  }

  function stop() {
    animations.forEach((animation) => animation.cancel())
    animations = []
  }

  const showOrigin = (visible: boolean) => {
    if (origin) origin.style.visibility = visible ? '' : 'hidden'
  }

  function visible(element: HTMLElement | null): element is HTMLElement {
    if (!element?.isConnected) return false
    const box = element.getBoundingClientRect()
    return box.width > 0 && box.bottom > 0 && box.top < window.innerHeight
  }

  async function run(from: Keyframe, to: Keyframe, opening: boolean, resumed = false) {
    const dialog = sheet()!
    const body = content()!
    const inner = opening ? to.width : from.width
    // El contenido no se encoge con la ventana: conserva su ancho y se va descubriendo.
    body.style.width = String(inner)
    const duration = opening ? 620 : 460
    animations = [
      dialog.animate([from, to], { duration, easing: spring(), fill: 'both' }),
      body.animate(
        opening
          ? [{ opacity: 0, filter: 'blur(10px)' }, { opacity: 1, filter: 'blur(0)' }]
          : [{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(8px)' }],
        { duration: opening ? 300 : 170, delay: opening ? 70 : 0, easing: 'ease-out', fill: 'both' },
      ),
    ]
    // La ventana y el botón se funden uno en otro: así ninguno aparece ni desaparece de golpe.
    if (origin && visible(origin)) {
      const timing = opening ? { duration: 130 } : { duration: 240, delay: 170 }
      const [hidden, shown] = [{ opacity: 0 }, { opacity: 1 }]
      const fade = { ...timing, easing: 'ease-in-out', fill: 'both' as const }
      if (!resumed) animations.push(dialog.animate(opening ? [hidden, shown] : [shown, hidden], fade))
      animations.push(origin.animate(opening ? [shown, hidden] : [hidden, shown], fade))
    }
    try {
      await animations[0]!.finished
      return true
    } catch {
      return false // la han interrumpido
    }
  }

  async function open() {
    const dialog = sheet()!
    const interrupted = dialog.open ? shape(dialog) : null
    stop()
    showOrigin(true)
    if (!interrupted) {
      origin = pressed && performance.now() - pressed.time < 800 && !dialog.contains(pressed.element) ? pressed.element : null
      dialog.showModal()
    }
    dialog.classList.remove('closing')
    content()!.style.width = ''
    if (reducedMotion()) return
    const to = shape(dialog)
    const from = interrupted ?? (visible(origin) ? shape(origin) : { ...to, bottom: `-${to.height}` })
    if (await run(from, to, true, !!interrupted)) {
      showOrigin(false)
      stop()
      content()!.style.width = ''
    }
  }

  // Cambia lo que hay dentro, y la ventana crece o encoge hasta su nuevo tamaño.
  async function resize(update: () => Promise<void>) {
    const dialog = sheet()
    if (!dialog?.open || reducedMotion()) return update()
    const from = shape(dialog)
    stop()
    content()!.style.width = ''
    await update()
    const change = dialog.animate([from, shape(dialog)], { duration: 520, easing: spring(), fill: 'both' })
    animations = [change]
    // Si la interrumpe otra animación, ya se encarga la otra.
    change.finished.then(stop, () => {})
  }

  async function close() {
    const dialog = sheet()
    if (!dialog?.open) return
    const from = shape(dialog)
    stop()
    if (!reducedMotion()) {
      dialog.classList.add('closing')
      showOrigin(true)
      const to = visible(origin) ? shape(origin) : { ...from, bottom: `-${from.height}` }
      if (!(await run(from, to, false))) return
    }
    dialog.close()
    finish()
  }

  // Deja todo como estaba, también si el navegador cierra la ventana por su cuenta.
  function finish() {
    stop()
    showOrigin(true)
    origin = null
    sheet()?.classList.remove('closing')
    const body = content()
    if (body) body.style.width = ''
  }

  onBeforeUnmount(finish)
  return { open, close, finish, resize }
}
