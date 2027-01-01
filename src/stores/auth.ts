import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { User } from '@supabase/supabase-js'
import { unsubscribe } from '@/lib/push'
import { supabase } from '@/lib/supabase'

// El "store" guarda quién ha iniciado sesión y lo comparte con toda la app.
export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const isLoggedIn = computed(() => user.value !== null)
  const name = computed(() => (user.value?.user_metadata.name as string | undefined) ?? '')

  let ready: Promise<void> | undefined

  // Recupera la sesión guardada en el navegador. Solo se ejecuta una vez.
  function init() {
    ready ??= supabase.auth.getSession().then(({ data }) => {
      user.value = data.session?.user ?? null
      // A partir de aquí Supabase nos avisa de cada entrada o salida.
      supabase.auth.onAuthStateChange((_event, session) => {
        user.value = session?.user ?? null
      })
    })
    return ready
  }

  async function signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    user.value = data.user
  }

  // Devuelve true si ya ha entrado, o false si antes debe confirmar el correo.
  async function signUp(name: string, email: string, password: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name }, emailRedirectTo: window.location.origin },
    })
    if (error) throw error
    user.value = data.session?.user ?? null
    return data.session !== null
  }

  async function sendPasswordReset(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/nueva-contrasena`,
    })
    if (error) throw error
  }

  async function updatePassword(password: string) {
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw error
  }

  async function signOut() {
    // Este dispositivo deja de recibir tus avisos. Si falla, no impide salir.
    await unsubscribe().catch(() => {})
    // 'local' cierra la sesión solo en este dispositivo.
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    if (error) throw error
    user.value = null
  }

  return { user, isLoggedIn, name, init, signIn, signUp, sendPasswordReset, updatePassword, signOut }
})
