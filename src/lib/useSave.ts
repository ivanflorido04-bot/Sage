import { ref } from 'vue'

// Lo que se repite en cada formulario: no guardar dos veces a la vez, y avisar si falla.
export function useSave() {
  const busy = ref(false)
  const error = ref('')

  async function save(task: () => Promise<void>, explain = (_error: unknown) => 'No se ha podido guardar. Comprueba tu conexión y prueba otra vez.') {
    if (busy.value) return
    busy.value = true
    error.value = ''
    try {
      await task()
    } catch (problem) {
      error.value = explain(problem)
    } finally {
      busy.value = false
    }
  }

  return { busy, error, save }
}
