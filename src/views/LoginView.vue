<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import AuthLayout from '@/components/AuthLayout.vue'
import BaseInput from '@/components/BaseInput.vue'
import FormError from '@/components/FormError.vue'
import SubmitButton from '@/components/SubmitButton.vue'
import { authErrorMessage } from '@/lib/authErrors'
import { validateEmail } from '@/lib/validation'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const form = reactive({ email: '', password: '' })
const errors = reactive({ email: '', password: '' })
const formError = ref('')
const loading = ref(false)

async function submit() {
  formError.value = ''
  errors.email = validateEmail(form.email)
  errors.password = form.password ? '' : 'Escribe tu contraseña.'
  if (errors.email || errors.password) return

  loading.value = true
  try {
    await auth.signIn(form.email.trim(), form.password)
    await router.push({ name: 'home' })
  } catch (error) {
    formError.value = authErrorMessage(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout title="Hola de nuevo" subtitle="Entra para seguir con tu diario.">
    <form class="space-y-5" novalidate @submit.prevent="submit">
      <FormError :message="formError" />
      <BaseInput v-model="form.email" label="Correo" type="email" autocomplete="email" :error="errors.email" />
      <BaseInput v-model="form.password" label="Contraseña" type="password" autocomplete="current-password" :error="errors.password" />
      <RouterLink :to="{ name: 'forgot' }" class="inline-block text-sm font-semibold text-lime hover:underline">
        ¿Has olvidado tu contraseña?
      </RouterLink>
      <SubmitButton :loading="loading">Entrar</SubmitButton>
    </form>
    <p class="mt-8 text-center text-mist">
      ¿No tienes cuenta?
      <RouterLink :to="{ name: 'register' }" class="font-semibold text-lime hover:underline">Crear cuenta</RouterLink>
    </p>
  </AuthLayout>
</template>
