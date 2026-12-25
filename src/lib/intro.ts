let played = false

// Devuelve true solo la primera vez: la entrada se ve al abrir la app,
// y no cada vez que cambias de pantalla.
export function shouldPlayIntro(): boolean {
  if (played) return false
  played = true
  return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
