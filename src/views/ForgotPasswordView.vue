<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import AuthLayout from '@/components/AuthLayout.vue'
import BaseInput from '@/components/BaseInput.vue'
import FormError from '@/components/FormError.vue'
import SubmitButton from '@/components/SubmitButton.vue'
import { authErrorMessage } from '@/lib/authErrors'
import { validateEmail } from '@/lib/validation'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const email = ref('')
const emailError = ref('')
const formError = ref('')
const loading = ref(false)
const sent = ref(false)

async function submit() {
  formError.value = ''
  emailError.value = validateEmail(email.value)
  if (emailError.value) return

  loading.value = true
  try {
    await auth.sendPasswordReset(email.value.trim())
    sent.value = true
  } catch (error) {
    formError.value = authErrorMessage(error)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthLayout title="Recupera tu contraseña" :subtitle="sent ? '' : 'Te enviaremos un enlace para crear una nueva.'">
    <!-- No decimos si la cuenta existe: así nadie puede averiguar quién usa la app -->
    <p v-if="sent" role="status" class="text-mist">
      Si <strong class="break-words text-white">{{ email }}</strong> tiene cuenta, recibirás el enlace en unos minutos.
    </p>
    <form v-else class="space-y-5" novalidate @submit.prevent="submit">
      <FormError :message="formError" />
      <BaseInput v-model="email" label="Correo" type="email" autocomplete="email" :error="emailError" />
      <SubmitButton :loading="loading">Enviar enlace</SubmitButton>
    </form>
    <RouterLink :to="{ name: 'login' }" class="mt-8 inline-block font-semibold text-lime hover:underline">Volver a entrar</RouterLink>
  </AuthLayout>
</template>
