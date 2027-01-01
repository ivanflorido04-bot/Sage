<script setup lang="ts">
import { ref } from 'vue'
import SettingsGroup from './SettingsGroup.vue'

// Lo que has decidido sobre el micrófono. Algunos navegadores no lo cuentan, y entonces no se enseña.
const states: Record<string, string> = { granted: 'Permitido', denied: 'Bloqueado', prompt: 'Te preguntará' }
const microphone = ref('')
navigator.permissions?.query({ name: 'microphone' as PermissionName }).then(
  ({ state }) => (microphone.value = states[state] ?? ''),
  () => {},
)

const topics = [
  { title: 'Fotos', text: 'Antes de salir de tu móvil, la foto se hace más pequeña y pierde sus datos ocultos, como el lugar. Después se envía a Groq o, si no responde, a NVIDIA, que puede usarla para mejorar sus modelos. La app no guarda la foto, solo lo que apuntas.' },
  { title: 'Voz', text: 'El dictado es el de tu navegador, que puede enviar el audio a su fabricante para pasarlo a texto. La app no guarda el audio.' },
  { title: 'Avisos', text: 'Si los enciendes, se guardan en tu cuenta la dirección de avisos de este dispositivo y tu zona horaria. El aviso pasa por el servicio de tu navegador, cifrado. Al apagarlos o cerrar la sesión, se borra.' },
  { title: 'Tu diario', text: 'Tus comidas, tu peso y tus respuestas se guardan en tu cuenta. Las demás cuentas no pueden verlas.' },
]
</script>

<template>
  <div class="space-y-4">
    <SettingsGroup v-for="{ title, text } in topics" :key="title" :title="title">
      <p class="px-4 py-3 text-[15px] text-pretty">{{ text }}</p>
    </SettingsGroup>
    <SettingsGroup title="Permisos" note="Para cambiarlo, toca el icono que hay junto a la dirección de la web y entra en los permisos.">
      <p v-if="microphone" class="flex min-h-12 items-center justify-between gap-3 px-4">Micrófono <span class="text-mist">{{ microphone }}</span></p>
      <p class="px-4 py-3 text-[15px] text-pretty">La cámara solo se abre cuando pulsas «Hacer foto».</p>
    </SettingsGroup>
  </div>
</template>
