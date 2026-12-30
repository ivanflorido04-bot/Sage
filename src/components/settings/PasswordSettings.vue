<script setup lang="ts">
import { isAuthError } from '@supabase/supabase-js'
import { reactive, ref } from 'vue'
import BaseInput from '../BaseInput.vue'
import FormError from '../FormError.vue'
import SubmitButton from '../SubmitButton.vue'
import { authErrorMessage } from '@/lib/authErrors'
import { useSave } from '@/lib/useSave'
import { MIN_PASSWORD, validateNewPassword } from '@/lib/validation'
import { useAuthStore } from '@/stores/auth'

const emit = defineEmits<{ done: [] }>()

const auth = useAuthStore()
const { busy, error, save } = useSave()
const form = reactive({ current: '', next: '' })
const errors = reactive({ current: '', next: '' })
const changed = ref(false)

function submit() {
  errors.current = form.current ? '' : 'Escribe la que usas ahora.'
  errors.next = validateNewPassword(form.next)
  if (errors.current || errors.next) return
  save(async () => {
    // Entramos otra vez con la de ahora: así nadie la cambia si te dejas el móvil abierto.
    try {
      await auth.signIn(auth.user!.email!, form.current)
    } catch (problem) {
      if (!isAuthError(problem) || problem.code !== 'invalid_credentials') throw problem
      errors.current = 'Esa no es tu contraseña de ahora.'
      return
    }
    await auth.updatePassword(form.next)
    form.current = form.next = ''
    changed.value = true
  }, authErrorMessage)
}
</script>

<template>
  <div>
    <div v-if="changed" class="space-y-5">
      <p role="status">Contraseña cambiada. La próxima vez, entra con la nueva.</p>
      <button type="button" class="glass-button glass-lime h-12 w-full rounded-full font-semibold" @click="emit('done')">Listo</button>
    </div>
    <form v-else class="space-y-5" novalidate @submit.prevent="submit">
      <FormError :message="error" />
      <!-- Oculto: le dice al gestor de contraseñas de qué cuenta es. -->
      <input type="text" autocomplete="username" :value="auth.user?.email" hidden readonly />
      <BaseInput v-model="form.current" label="Contraseña de ahora" type="password" autocomplete="current-password" :error="errors.current" />
      <BaseInput v-model="form.next" label="Contraseña nueva" type="password" autocomplete="new-password" :hint="`Al menos ${MIN_PASSWORD} caracteres.`" :error="errors.next" />
      <SubmitButton :loading="busy">Cambiarla</SubmitButton>
    </form>
  </div>
</template>
