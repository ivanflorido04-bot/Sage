<script setup lang="ts">
import { computed } from 'vue'
import FormError from '../FormError.vue'
import SettingsGroup from './SettingsGroup.vue'
import SettingsRow from './SettingsRow.vue'
import { defaultChecklist } from '@/lib/checklist'
import { animals, defaultMascot } from '@/lib/mascot'
import { formatNumber } from '@/lib/meals'
import { formatDecimal } from '@/lib/nutrition'
import type { SettingsPage } from '@/lib/settings'
import { canHaveGoal } from '@/lib/weight'
import { useDiaryStore } from '@/stores/diary'
import { useFoodsStore } from '@/stores/foods'
import { useRemindersStore } from '@/stores/reminders'

defineEmits<{ go: [page: SettingsPage] }>()

const diary = useDiaryStore()
const foods = useFoodsStore()
const reminders = useRemindersStore()
const mascot = computed(() => animals.find(({ id }) => id === (diary.mascot ?? defaultMascot).animal)?.label)
const waiting = computed(() => !diary.profileReady) // sin tus datos no dejamos cambiarlos
</script>

<template>
  <div class="space-y-3.5">
    <FormError v-if="waiting && diary.failed" message="Tus datos no se han podido cargar. Recarga la página y prueba otra vez." />

    <SettingsGroup>
      <SettingsRow label="Nombre y cuenta" @click="$emit('go', 'account')">
        <span class="flex items-center gap-3.5 py-1.5">
          <span class="glass-button grid size-12 shrink-0 place-items-center rounded-full text-xl font-bold uppercase">{{ diary.name.charAt(0) || '?' }}</span>
          <span class="min-w-0">
            <span class="block truncate text-lg leading-6 font-bold">{{ diary.name || 'Tu cuenta' }}</span>
            <span class="block text-sm text-mist">Nombre y cuenta</span>
          </span>
        </span>
      </SettingsRow>
    </SettingsGroup>

    <SettingsGroup title="Tu plan">
      <SettingsRow icon="calories" label="Calorías y macros" :value="diary.goal ? `${formatNumber(diary.goal)} kcal` : 'Sin poner'" :disabled="waiting" @click="$emit('go', 'calories')" />
      <SettingsRow v-if="canHaveGoal(diary.quiz)" icon="weight" label="Meta de peso" :value="diary.weightGoal ? `${formatDecimal(diary.weightGoal)} kg` : 'Sin poner'" :disabled="waiting" @click="$emit('go', 'weight')" />
      <SettingsRow icon="quiz" label="Cuestionario" :value="diary.quiz ? undefined : 'Sin hacer'" :to="{ name: 'quiz' }" />
    </SettingsGroup>

    <SettingsGroup title="Tu día">
      <SettingsRow icon="checklist" label="Checklist" :value="(diary.checklist ?? defaultChecklist).length" :disabled="waiting" @click="$emit('go', 'checklist')" />
      <SettingsRow icon="reminders" label="Avisos" :value="reminders.on ? 'Encendidos' : 'Apagados'" @click="$emit('go', 'reminders')" />
      <SettingsRow icon="foods" label="Mis platos y alimentos" :value="foods.mine.length" @click="$emit('go', 'foods')" />
    </SettingsGroup>

    <SettingsGroup title="Aspecto">
      <SettingsRow icon="mascot" label="Mascota" :value="mascot" :disabled="waiting" @click="$emit('go', 'mascot')" />
      <SettingsRow icon="look" label="Cristal y movimiento" @click="$emit('go', 'look')" />
    </SettingsGroup>

    <SettingsGroup title="Privacidad">
      <SettingsRow icon="privacy" label="Fotos, voz y permisos" @click="$emit('go', 'privacy')" />
      <SettingsRow icon="export" label="Descargar mis datos" @click="$emit('go', 'export')" />
    </SettingsGroup>
  </div>
</template>
