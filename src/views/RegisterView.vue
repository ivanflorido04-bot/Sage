<script setup lang="ts">
import { reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import AuthLayout from '@/components/AuthLayout.vue'
import BaseInput from '@/components/BaseInput.vue'
import FormError from '@/components/FormError.vue'
import SubmitButton from '@/components/SubmitButton.vue'
import { authErrorMessage } from '@/lib/authErrors'
import { MIN_PASSWORD, validateEmail, validateNewPassword } from '@/lib/validation'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const form = reactive({ name: '', email: '', password: '' })
const errors = reactive({ name: '', email: '', password: '' })
const formError = ref('')
const loading = ref(false)
const sentTo = ref('')

async function submit() {
  formError.value = ''
  errors.name = form.name.trim() ? '' : 'Escribe tu nombre.'
  errors.email = validateEmail(form.email)
  errors.password = validateNewPassword(form.password)
  if (errors.name || errors.email || errors.password) return

  loading.value = true
  try {
    const entered = await auth.signUp(form.name.trim(), form.email.trim(), form.password)
    if (entered) await router.push({ name: 'home' })
    else sentTo.value = form.email.trim()
  } catch (error) {
    formError.value = authErrorMessage(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout v-if="sentTo" title="Revisa tu correo">
    <p class="text-mist">
      Si <strong class="break-words text-white">{{ sentTo }}</strong> no tenía cuenta, recibirás un enlace para confirmarla.
      Si no lo ves, mira en la carpeta de spam.
    </p>
    <RouterLink :to="{ name: 'login' }" class="mt-6 inline-block font-semibold text-lime hover:underline">Ir a entrar</RouterLink>
  </AuthLayout>

  <AuthLayout v-else title="Crea tu cuenta" subtitle="Tu diario será privado, solo para ti.">
    <form class="space-y-5" novalidate @submit.prevent="submit">
      <FormError :message="formError" />
      <BaseInput v-model="form.name" label="Nombre" autocomplete="given-name" :error="errors.name" />
      <BaseInput v-model="form.email" label="Correo" type="email" autocomplete="email" :error="errors.email" />
      <BaseInput
        v-model="form.password" label="Contraseña" type="password" autocomplete="new-password"
        :hint="`Al menos ${MIN_PASSWORD} caracteres.`" :error="errors.password"
      />
      <SubmitButton :loading="loading">Crear cuenta</SubmitButton>
    </form>
    <p class="mt-8 text-center text-mist">
      ¿Ya tienes cuenta?
      <RouterLink :to="{ name: 'login' }" class="font-semibold text-lime hover:underline">Entrar</RouterLink>
    </p>
  </AuthLayout>
</template>
