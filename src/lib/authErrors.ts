import { isAuthError } from '@supabase/supabase-js'

// Supabase devuelve un código por cada error. Aquí lo traducimos a algo que ayude al usuario.
const messages: Record<string, string> = {
  invalid_credentials: 'El correo o la contraseña no son correctos.',
  email_not_confirmed: 'Falta confirmar tu correo. Busca el mensaje que te enviamos.',
  email_address_invalid: 'Ese correo no es válido. Revísalo.',
  weak_password: 'Esa contraseña es demasiado fácil de adivinar. Prueba con una más larga.',
  same_password: 'La contraseña nueva tiene que ser distinta de la anterior.',
  over_email_send_rate_limit: 'Se han enviado demasiados correos. Espera un rato y prueba otra vez.',
  over_request_rate_limit: 'Demasiados intentos seguidos. Espera unos minutos.',
}

export function authErrorMessage(error: unknown): string {
  if (isAuthError(error)) {
    if (error.code && messages[error.code]) return messages[error.code]!
    if (error.name === 'AuthRetryableFetchError') {
      return 'No hay conexión con el servidor. Comprueba tu internet y prueba otra vez.'
    }
  }
  return 'Algo ha fallado. Prueba otra vez en unos minutos.'
}
