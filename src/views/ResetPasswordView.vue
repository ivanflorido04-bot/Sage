<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import AuthLayout from '@/components/AuthLayout.vue'
import BaseInput from '@/components/BaseInput.vue'
import FormError from '@/components/FormError.vue'
import SubmitButton from '@/components/SubmitButton.vue'
import { authErrorMessage } from '@/lib/authErrors'
import { MIN_PASSWORD, validateNewPassword } from '@/lib/validation'
import { useAuthStore } from '@/stores/auth'

// El enlace del correo inicia sesión. Si no hay sesión, el enlace no valía.
const auth = useAuthStore()
const router = useRouter()
const password = ref('')
const passwordError = ref('')
const formError = ref('')
const loading = ref(false)

async function submit() {
  formError.value = ''
  passwordError.value = validateNewPassword(password.value)
  if (passwordError.value) return

  loading.value = true
  try {
    await auth.updatePassword(password.value)
    await router.push({ name: 'home' })
  } catch (error) {
    formError.value = authErrorMessage(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout v-if="auth.isLoggedIn" title="Crea una contraseña nueva">
    <form class="space-y-5" novalidate @submit.prevent="submit">
      <FormError :message="formError" />
      <BaseInput
        v-model="password" label="Contraseña nueva" type="password" autocomplete="new-password"
        :hint="`Al menos ${MIN_PASSWORD} caracteres.`" :error="passwordError"
      />
      <SubmitButton :loading="loading">Guardar contraseña</SubmitButton>
    </form>
  </AuthLayout>
  <AuthLayout v-else title="Este enlace ya no sirve" subtitle="Ha caducado o ya se ha usado.">
    <RouterLink :to="{ name: 'forgot' }" class="font-semibold text-lime hover:underline">Pedir otro enlace</RouterLink>
  </AuthLayout>
</template>
