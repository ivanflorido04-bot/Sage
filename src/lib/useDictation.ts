import { onBeforeUnmount, ref } from 'vue'

// El dictado del propio navegador: es gratis y no necesita clave.
// TypeScript todavía no lo conoce, así que describimos solo lo que usamos.
interface Recognition {
  lang: string
  interimResults: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
}
type Constructor = new () => Recognition

const { SpeechRecognition, webkitSpeechRecognition } = window as { SpeechRecognition?: Constructor; webkitSpeechRecognition?: Constructor }
const Recognizer = SpeechRecognition ?? webkitSpeechRecognition

const writeInstead = 'Escríbelo aquí, o usa el micrófono de tu teclado.'
const messages: Record<string, string> = {
  'no-speech': 'No te he oído. Prueba otra vez, más cerca del micrófono.',
  'audio-capture': `No encuentro ningún micrófono. ${writeInstead}`,
  'not-allowed': `No tengo permiso para usar el micrófono. Puedes dárselo a esta web en los ajustes del navegador. ${writeInstead}`,
  network: `El dictado necesita conexión y no ha respondido. ${writeInstead}`,
}

export function useDictation() {
  const listening = ref(false)
  const heard = ref('') // lo que va entendiendo, en directo
  const error = ref('')
  let recognition: Recognition | null = null
  let timer = 0

  function finish(message = '') {
    clearTimeout(timer)
    recognition = null
    error.value = message
    listening.value = false
  }

  function start() {
    stop()
    heard.value = error.value = ''
    if (!Recognizer) return
    const mine = (recognition = new Recognizer())
    mine.lang = 'es-ES'
    mine.interimResults = true
    let problem = ''
    mine.onresult = ({ results }) => {
      if (recognition !== mine) return
      clearTimeout(timer)
      // Lo leemos entero cada vez, así no se repite nada.
      heard.value = Array.from(results, (result) => result[0]!.transcript.trim()).join(' ')
    }
    mine.onerror = (event) => (problem = event.error)
    // Termina solo cuando te callas.
    mine.onend = () => {
      if (recognition !== mine) return
      if (heard.value) finish()
      else finish(messages[problem || 'no-speech'] ?? `El dictado no funciona en este navegador. ${writeInstead}`)
    }
    // Hay navegadores que dicen tener dictado y nunca contestan.
    timer = window.setTimeout(() => {
      if (recognition !== mine) return
      finish(messages['no-speech'])
      mine.abort()
    }, 12_000)
    try {
      mine.start()
      listening.value = true
    } catch {
      finish(`El dictado no funciona en este navegador. ${writeInstead}`)
    }
  }

  // Termina ya y se queda con lo que ha oído.
  function done() {
    recognition?.stop()
    clearTimeout(timer)
    timer = window.setTimeout(finish, 1500) // por si el navegador no avisa de que ha terminado
  }

  // Lo apaga y olvida lo que estuviera oyendo.
  function stop() {
    const old = recognition
    finish()
    heard.value = ''
    old?.abort()
  }

  onBeforeUnmount(stop)
  return { supported: !!Recognizer, listening, heard, error, start, done, stop }
}

export type Dictation = ReturnType<typeof useDictation>
