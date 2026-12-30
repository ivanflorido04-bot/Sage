<script setup lang="ts">
import GlassSwitch from '../GlassSwitch.vue'
import SmoothSlider from '../quiz/SmoothSlider.vue'
import SettingsGroup from './SettingsGroup.vue'
import { look } from '@/lib/look'

const canVibrate = 'vibrate' in navigator && matchMedia('(pointer: coarse)').matches
</script>

<template>
  <div class="space-y-4">
    <div class="demo grid h-36 place-items-center rounded-3xl" aria-hidden="true">
      <span v-glass class="glass rounded-full px-8 py-3.5 font-semibold">Así se ve</span>
    </div>
    <SettingsGroup title="Cristal" note="Más opaco se lee mejor. Más claro deja ver lo de detrás.">
      <div class="px-4 pt-3 pb-3.5">
        <p class="font-semibold">Transparencia</p>
        <SmoothSlider v-model="look.clarity" label="Transparencia del cristal" :min="0" :max="100" :step="5" :value-text="`${look.clarity} %`" />
        <p class="flex justify-between text-sm text-mist"><span>Más opaco</span><span>Más claro</span></p>
      </div>
    </SettingsGroup>
    <SettingsGroup title="Movimiento" note="Se guarda en este dispositivo. Si tu móvil ya pide menos movimiento, la app le hace caso.">
      <GlassSwitch v-model="look.motion" class="px-4" label="Animaciones" />
      <GlassSwitch v-model="look.mascot" class="px-4" label="Mascota animada" />
      <GlassSwitch v-if="canVibrate" v-model="look.vibrate" class="px-4" label="Vibrar al tocar" />
    </SettingsGroup>
  </div>
</template>

<style scoped>
.demo {
  background:
    radial-gradient(circle at 27% 38%, #ff8f5a 0 2.1rem, transparent calc(2.1rem + 1px)),
    radial-gradient(circle at 68% 64%, var(--color-lime) 0 2.7rem, transparent calc(2.7rem + 1px)),
    #0c2217;
}
</style>
