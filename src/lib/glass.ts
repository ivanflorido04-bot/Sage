import type { Directive } from 'vue'

// Doblar lo que hay detrás solo lo hacen bien los navegadores con motor de Chrome.
const canRefract = 'userAgentData' in navigator

const lenses = new Map<string, string>() // tamaño → filtro ya creado
let defs: SVGSVGElement | undefined

const svg = <K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number>) => {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value))
  return element
}

// Un «mapa»: el color de cada punto dice hacia dónde y cuánto se dobla la luz ahí.
// En el centro no se dobla nada. En el borde curvo, cada vez más, como en una gota de agua.
function drawMap(width: number, height: number, radius: number, bezel: number, soft: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')!
  const image = context.createImageData(width, height)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Distancia hasta el borde redondeado, y hacia dónde queda.
      const px = x + 0.5 - width / 2
      const py = y + 0.5 - height / 2
      const qx = Math.abs(px) - (width / 2 - radius)
      const qy = Math.abs(py) - (height / 2 - radius)
      const corner = qx > 0 && qy > 0
      const inside = radius - (corner ? Math.hypot(qx, qy) : Math.max(qx, qy))
      const depth = Math.max(0, Math.min(1, inside / bezel))
      const bend = soft ? (1 - depth) ** 2 : 1 - Math.sqrt(1 - (1 - depth) ** 2)
      const length = corner ? Math.hypot(qx, qy) || 1 : 1
      const nx = corner ? qx / length : qx > qy ? 1 : 0
      const ny = corner ? qy / length : qx > qy ? 0 : 1
      const i = (y * width + x) * 4
      image.data[i] = 128 - Math.sign(px) * nx * bend * 127
      image.data[i + 1] = 128 - Math.sign(py) * ny * bend * 127
      image.data[i + 2] = 128
      image.data[i + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

// `soft` dobla menos, sin llegar a repetir la imagen: para leer lo que hay debajo.
function lensFor(width: number, height: number, cornerRadius: number, soft: boolean) {
  const radius = Math.min(cornerRadius, width / 2, height / 2)
  const key = `${width}-${height}-${Math.round(radius)}${soft ? '-soft' : ''}`
  const known = lenses.get(key)
  if (known) return known

  if (!defs) {
    defs = svg('svg', { width: 0, height: 0, 'aria-hidden': 'true', style: 'position:absolute' })
    document.body.append(defs)
  }
  // No guardamos lentes sin fin: al girar el móvil o cambiar la ventana salen tamaños nuevos.
  if (lenses.size > 24) {
    const [oldest] = lenses.keys()
    lenses.delete(oldest!)
    document.getElementById(`lens-${oldest}`)?.remove()
  }

  const bezel = Math.max(6, Math.min(radius, 26))
  const area = { x: 0, y: 0, width, height }
  const filter = svg('filter', {
    id: `lens-${key}`, ...area, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB',
  })
  filter.append(
    svg('feImage', { href: drawMap(width, height, radius, bezel, soft), ...area, result: 'map', preserveAspectRatio: 'none' }),
    svg('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale: bezel * (soft ? 0.6 : 2.4), xChannelSelector: 'R', yChannelSelector: 'G' }),
  )
  defs.append(filter)
  const url = `url(#lens-${key})`
  lenses.set(key, url)
  return url
}

const observers = new WeakMap<Element, () => void>()

// v-glass (o v-glass.soft): pone a un elemento .glass una lente hecha a su medida, y la rehace si cambia de tamaño.
export const vGlass: Directive<HTMLElement> = {
  mounted(element, { modifiers }) {
    if (!canRefract) return
    let timer = 0
    let current = ''
    const observer = new ResizeObserver(() => {
      const { offsetWidth: width, offsetHeight: height } = element
      if (`${width}-${height}` === current) return
      current = `${width}-${height}`
      // Mientras cambia de tamaño, sin lente: una que no encaja se ve peor que ninguna.
      element.style.removeProperty('--lens')
      clearTimeout(timer)
      if (!width || !height) return
      timer = window.setTimeout(() => {
        const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius)
        element.style.setProperty('--lens', lensFor(width, height, radius, !!modifiers.soft))
      }, 60)
    })
    observer.observe(element)
    observers.set(element, () => {
      clearTimeout(timer)
      observer.disconnect()
    })
  },
  unmounted(element, { modifiers }) {
    observers.get(element)?.()
  },
}

// Guardamos dónde está el dedo para que el brillo salga de ahí.
document.addEventListener(
  'pointerdown',
  (event) => {
    const pressed = (event.target as Element).closest<HTMLElement>('.glass-button, .glass-touch')
    if (!pressed) return
    const box = pressed.getBoundingClientRect()
    pressed.style.setProperty('--x', `${event.clientX - box.x}px`)
    pressed.style.setProperty('--y', `${event.clientY - box.y}px`)
  },
  { capture: true, passive: true },
)
