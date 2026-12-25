export const MIN_PASSWORD = 8

// Cada función devuelve el mensaje de error, o '' si el valor es correcto.
export function validateEmail(email: string): string {
  if (!email.trim()) return 'Escribe tu correo.'
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Ese correo no parece completo.'
  return ''
}

export function validateNewPassword(password: string): string {
  return password.length < MIN_PASSWORD ? `Usa al menos ${MIN_PASSWORD} caracteres.` : ''
}
