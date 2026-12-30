// Guardamos los días como texto "2026-12-25", igual que la base de datos.
// Así una comida no cambia de día por la zona horaria.
export function toDay(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export const today = () => toDay(new Date())

// A las 12 del mediodía, para que el cambio de hora no nos mueva de día.
const toDate = (day: string) => new Date(`${day}T12:00:00`)

export function addDays(day: string, amount: number): string {
  const date = toDate(day)
  date.setDate(date.getDate() + amount)
  return toDay(date)
}

// Cuántos días van de uno a otro.
export const daysBetween = (from: string, to: string) => Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000)

// Los siete días de la semana, de lunes a domingo.
export function weekOf(day: string): string[] {
  const sinceMonday = (toDate(day).getDay() + 6) % 7
  const monday = addDays(day, -sinceMonday)
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i))
}

export function longDate(day: string): string {
  const text = toDate(day).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// «12 dic»
export const dayAndMonth = (day: string) => toDate(day).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })

export const shortDate = (day: string) => `${'DLMXJVS'[toDate(day).getDay()]} ${toDate(day).getDate()}`
