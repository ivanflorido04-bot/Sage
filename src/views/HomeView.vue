<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import AppLogo from '@/components/AppLogo.vue'
import FormError from '@/components/FormError.vue'
import { authErrorMessage } from '@/lib/authErrors'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const error = ref('')

async function leave() {
  try {
    await auth.signOut()
    await router.push({ name: 'login' })
  } catch (e) {
    error.value = authErrorMessage(e)
  }
}
</script>

<template>
  <div class="mx-auto max-w-2xl px-6 py-8">
    <header class="flex items-center justify-between">
      <AppLogo class="text-leaf" />
      <button type="button" class="rounded-lg px-3 py-2 font-semibold text-leaf hover:bg-leaf/10" @click="leave">Salir</button>
    </header>
    <main class="mt-16">
      <FormError :message="error" />
      <h1 class="text-3xl font-bold tracking-tight">Hola{{ auth.name ? `, ${auth.name}` : '' }}</h1>
      <p class="mt-2 text-muted">Ya has entrado. Aquí irá tu diario de comidas.</p>
    </main>
  </div>
</template>
