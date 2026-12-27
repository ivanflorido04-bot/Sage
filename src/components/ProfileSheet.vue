<script setup lang="ts">
import { reactive, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import BaseInput from './BaseInput.vue'
import BaseSheet from './BaseSheet.vue'
import FormError from './FormError.vue'
import SubmitButton from './SubmitButton.vue'
import { authErrorMessage } from '@/lib/authErrors'
import { parseCalories } from '@/lib/meals'
import { useAuthStore } from '@/stores/auth'
import { useDiaryStore } from '@/stores/diary'

const open = defineModel<boolean>({ required: true })

const auth = useAuthStore()
const diary = useDiaryStore()
const form = reactive({ name: '', goal: '' })
const errors = reactive({ name: '', goal: '' })
const formError = ref('')
const saving = ref(false)

watch(open, (value) => {
  if (!value) return
  fill()
  errors.name = errors.goal = formError.value = ''
})

// Si la abres antes de que lleguen tus datos, los ponemos al llegar.
watch(() => diary.profileReady, fill)

function fill() {
  form.name = diary.name
  form.goal = diary.goal ? String(diary.goal) : ''
}

async function submit() {
  if (saving.value) return
  const name = form.name.trim()
  const goal = parseCalories(form.goal, 1)
  errors.name = !name ? 'Escribe tu nombre.' : name.length > 80 ? 'Usa como mucho 80 letras.' : ''
  // El objetivo se puede dejar vacío.
  errors.goal = form.goal.trim() && goal === null ? 'Escribe un número entero de kcal.' : ''
  if (errors.name || errors.goal) return
  if (!diary.profileReady) {
    formError.value = 'Tu perfil no se ha podido cargar. Recarga la página y prueba otra vez.'
    return
  }

  saving.value = true
  formError.value = ''
  try {
    await diary.saveProfile(name, goal)
    open.value = false
  } catch {
    formError.value = 'No se ha podido guardar. Comprueba tu conexión y prueba otra vez.'
  } finally {
    saving.value = false
  }
}

async function leave() {
  try {
    await auth.signOut() // HomeView detecta que ya no hay sesión y vuelve al login
  } catch (error) {
    formError.value = authErrorMessage(error)
  }
}
</script>

<template>
  <BaseSheet v-model="open" title="Tu perfil" :subtitle="auth.user?.email">
    <form class="space-y-5" novalidate @submit.prevent="submit">
      <FormError :message="formError" />
      <BaseInput v-model="form.name" label="Nombre" autocomplete="given-name" :error="errors.name" />
      <BaseInput
        v-model="form.goal" label="Objetivo diario (kcal)" autocomplete="off" inputmode="numeric" :error="errors.goal"
      />
      <SubmitButton :loading="saving">Guardar</SubmitButton>
    </form>
    <RouterLink :to="{ name: 'quiz' }" class="glass-button mt-3 grid h-13 place-items-center rounded-full font-semibold">
      {{ diary.quiz ? 'Cambiar mis respuestas' : 'Calcularlo con el cuestionario' }}
    </RouterLink>
    <button
      type="button" class="mt-2 -mb-2 h-11 w-full rounded-full font-semibold text-mist transition-colors hover:bg-white/8 hover:text-white"
      @click="leave"
    >
      Cerrar sesión
    </button>
  </BaseSheet>
</template>
