<script setup lang="ts">
import { ref } from 'vue'
import BaseInput from '../BaseInput.vue'
import FormError from '../FormError.vue'
import SubmitButton from '../SubmitButton.vue'
import SettingsGroup from './SettingsGroup.vue'
import SettingsRow from './SettingsRow.vue'
import { authErrorMessage } from '@/lib/authErrors'
import { useSave } from '@/lib/useSave'
import { useAuthStore } from '@/stores/auth'
import { useDiaryStore } from '@/stores/diary'

const emit = defineEmits<{ done: []; password: [] }>()

const auth = useAuthStore()
const diary = useDiaryStore()
const { busy, error, save } = useSave()
const name = ref(diary.name)
const nameError = ref('')

function submit() {
  const chosen = name.value.trim()
  nameError.value = !chosen ? 'Escribe tu nombre.' : chosen.length > 80 ? 'Usa como mucho 80 letras.' : ''
  if (nameError.value) return
  save(async () => {
    await diary.saveName(chosen)
    emit('done')
  })
}

// HomeView detecta que ya no hay sesión y vuelve al login.
const leave = () => save(auth.signOut, authErrorMessage)
</script>

<template>
  <div class="space-y-5">
    <form class="space-y-5" novalidate @submit.prevent="submit">
      <FormError :message="error" />
      <BaseInput v-model="name" label="Nombre" autocomplete="given-name" :error="nameError" />
      <SubmitButton :loading="busy">Guardar</SubmitButton>
    </form>
    <SettingsGroup title="Tu correo" note="Es el que usas para entrar.">
      <p class="px-4 py-3.5 break-words">{{ auth.user?.email }}</p>
      <SettingsRow label="Cambiar la contraseña" @click="$emit('password')" />
    </SettingsGroup>
    <button type="button" :disabled="busy" class="-mb-2 h-11 w-full rounded-full font-semibold text-coral transition-colors hover:bg-white/8" @click="leave">Cerrar sesión</button>
  </div>
</template>
