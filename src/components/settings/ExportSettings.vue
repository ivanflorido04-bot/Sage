<script setup lang="ts">
import FormError from '../FormError.vue'
import { downloadAll, downloadMeals } from '@/lib/export'
import { useSave } from '@/lib/useSave'

const { busy, error, save } = useSave()
const start = (task: () => Promise<void>) => save(task, () => 'No se han podido descargar. Comprueba tu conexión y prueba otra vez.')
</script>

<template>
  <div class="space-y-4">
    <p class="text-pretty">Son tuyos: llévatelos cuando quieras. Se descargan en este dispositivo.</p>
    <FormError :message="error" />
    <div>
      <button type="button" :disabled="busy" class="glass-button glass-lime h-12 w-full rounded-full font-semibold disabled:opacity-70" @click="start(downloadMeals)">Mis comidas, para Excel</button>
      <p class="mt-2 px-4 text-[13px] text-pretty text-mist">Una tabla con cada comida, su día, sus calorías y sus macros.</p>
    </div>
    <div>
      <button type="button" :disabled="busy" class="glass-button h-12 w-full rounded-full font-semibold disabled:opacity-70" @click="start(downloadAll)">Copia completa</button>
      <p class="mt-2 px-4 text-[13px] text-pretty text-mist">Todo: comidas, peso, platos, alimentos, objetivos y respuestas. Es un archivo JSON, pensado para guardarlo o llevarlo a otra app.</p>
    </div>
  </div>
</template>
