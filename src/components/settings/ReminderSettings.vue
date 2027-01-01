<script setup lang="ts">
import { ref, watch } from 'vue'
import FormError from '../FormError.vue'
import GlassSwitch from '../GlassSwitch.vue'
import SettingsGroup from './SettingsGroup.vue'
import { canPush, sendTest } from '@/lib/push'
import { useSave } from '@/lib/useSave'
import { FIRST_TIME, LAST_TIME, useRemindersStore, type ReminderMeal } from '@/stores/reminders'

const reminders = useRemindersStore()
const { busy, error, save } = useSave()

const rows: { id: ReminderMeal; label: string }[] = [
  { id: 'breakfast', label: 'Desayuno' },
  { id: 'lunch', label: 'Comida' },
  { id: 'dinner', label: 'Cena' },
]
const inDev = import.meta.env.DEV

// El interruptor se mueve al tocarlo. Si no sale bien, vuelve a su sitio.
const wanted = ref(reminders.on)
watch(() => reminders.on, (on) => (wanted.value = on))
const sent = ref(false)

async function toggle(on: boolean) {
  wanted.value = on
  sent.value = false
  await save(
    async () => {
      if (!on) await reminders.turnOff()
      else if (!(await reminders.turnOn()) && reminders.permission !== 'denied') error.value = 'Para avisarte necesito que lo permitas cuando el navegador te pregunte.'
    },
    () => `No se han podido ${on ? 'encender' : 'apagar'} los avisos. Comprueba tu conexión y prueba otra vez.`,
  )
  wanted.value = reminders.on
}

// Cada cambio se guarda solo, sin botón.
async function change(id: ReminderMeal, next: { at?: string; active?: boolean }) {
  error.value = ''
  try {
    await reminders.change(id, next)
  } catch {
    error.value = 'No se ha podido guardar. Comprueba tu conexión y prueba otra vez.'
  }
}

function changeTime(id: ReminderMeal, at: string) {
  if (at >= FIRST_TIME && at <= LAST_TIME) change(id, { at })
  else if (at) error.value = 'Elige una hora entre las 5:00 y las 23:30.'
}

const test = () => save(async () => {
  sent.value = false
  await sendTest()
  sent.value = true
}, () => 'No se ha podido enviar la prueba. Apaga los avisos, enciéndelos y prueba otra vez.')
</script>

<template>
  <div class="space-y-4">
    <FormError :message="error" />
    <p v-if="!canPush || inDev" class="text-pretty text-mist">
      {{ inDev ? 'En local no hay avisos: se prueban en la app publicada.' : 'Este navegador no puede recibir avisos. En un iPhone, añade antes la app a la pantalla de inicio.' }}
    </p>
    <p v-else-if="reminders.failed" role="alert" class="text-coral">Tus avisos no se han podido cargar. Recarga la página y prueba otra vez.</p>
    <p v-else-if="reminders.permission === 'denied'" class="text-pretty text-mist">
      Tienes los avisos de esta app bloqueados. Permítelos en los ajustes de tu móvil o en los permisos de la web, y vuelve a abrir la app.
    </p>
    <template v-else>
      <SettingsGroup note="Te aviso solo si a esa hora no has apuntado nada, y una sola vez por comida. Si pasas 3 días sin abrir la app, paro hasta que vuelvas.">
        <GlassSwitch :model-value="wanted" class="px-4" :class="{ 'pointer-events-none': busy || !reminders.ready }" label="Avisos en este dispositivo" @update:model-value="toggle" />
      </SettingsGroup>

      <!-- Apagados se ven igual, pero más tenues: así nada aparece de golpe al encenderlos. -->
      <div class="space-y-4 transition-opacity duration-300" :class="{ 'opacity-45': !wanted }" :inert="!wanted">
        <SettingsGroup title="Cuándo" note="La hora es aproximada: el móvil puede retrasar un aviso unos minutos para ahorrar batería.">
          <div v-for="{ id, label } in rows" :key="id" class="flex items-center gap-3 px-4 max-[359px]:gap-2 max-[359px]:px-3">
            <input
              :value="reminders.meals[id].at" type="time" :min="FIRST_TIME" :max="LAST_TIME" :disabled="!reminders.meals[id].active" :aria-label="`Hora del aviso: ${label}`"
              class="time relative h-9 shrink-0 rounded-full bg-white/10 px-3 font-semibold tabular-nums max-[359px]:px-2 max-[359px]:text-sm transition-opacity disabled:opacity-45"
              @change="changeTime(id, ($event.target as HTMLInputElement).value)"
            />
            <GlassSwitch :model-value="reminders.meals[id].active" class="min-w-0 flex-1" :label="label" @update:model-value="(active) => change(id, { active })" />
          </div>
        </SettingsGroup>
        <button type="button" :disabled="busy" class="glass-button h-12 w-full rounded-full font-semibold" @click="test">Enviar una prueba</button>
      </div>
      <p class="min-h-5 text-center text-sm text-mist" aria-live="polite">{{ sent ? 'Enviada. Te llegará en unos segundos.' : '' }}</p>
    </template>
  </div>
</template>

<style scoped>
/* El reloj del navegador ocupa toda la pastilla, sin verse: toques donde toques, se abre. */
.time::-webkit-calendar-picker-indicator {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  cursor: pointer;
  opacity: 0;
}
</style>
