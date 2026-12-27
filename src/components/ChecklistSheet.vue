<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import BaseSheet from './BaseSheet.vue'
import FormError from './FormError.vue'
import GlassSwitch from './GlassSwitch.vue'
import SubmitButton from './SubmitButton.vue'
import { defaultChecklist, shortName } from '@/lib/checklist'
import { mealTypes } from '@/lib/meals'
import { useDiaryStore } from '@/stores/diary'
import { useFoodsStore } from '@/stores/foods'

const open = defineModel<boolean>({ required: true })

const diary = useDiaryStore()
const foods = useFoodsStore()
const chosen = reactive<Record<string, boolean>>({})
const saving = ref(false)
const formError = ref('')

const groups = computed(() => [
  { title: 'Comidas', note: 'Se marcan solas al apuntarlas.', items: mealTypes.map(({ id, label }) => ({ id, label, hint: '' })) },
  {
    title: 'Suplementos',
    note: 'Los marcas tú, y se apuntan en Snacks. ¿Falta alguno? Créalo desde «Añadir comida».',
    items: foods.all
      .filter((food, i, all) => food.kind === 'supplement' && all.findIndex(({ name }) => name === food.name) === i)
      .map(({ name, servingGrams, serving, unit }) => ({ id: name, label: shortName(name), hint: `1 ${serving} · ${servingGrams} ${unit}` })),
  },
])

watch(open, (value) => {
  if (!value) return
  formError.value = ''
  const current = diary.checklist ?? defaultChecklist
  for (const { items } of groups.value) for (const { id } of items) chosen[id] = current.includes(id)
})

async function submit() {
  if (saving.value) return
  const ids = groups.value.flatMap(({ items }) => items.map(({ id }) => id)).filter((id) => chosen[id])
  if (ids.length > 30) {
    formError.value = 'Elige como mucho 30.'
    return
  }
  saving.value = true
  formError.value = ''
  try {
    await diary.saveChecklist(ids)
    open.value = false
  } catch {
    formError.value = 'No se ha podido guardar. Comprueba tu conexión y prueba otra vez.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseSheet v-model="open" title="Tu checklist">
    <form class="space-y-5" @submit.prevent="submit">
      <FormError :message="formError" />
      <fieldset v-for="group in groups" :key="group.title">
        <legend class="mb-1.5 text-sm font-semibold text-mist">{{ group.title }}</legend>
        <div class="divide-y divide-white/10 rounded-3xl bg-black/20 px-4 py-1">
          <GlassSwitch v-for="item in group.items" :key="item.id" v-model="chosen[item.id]!" :label="item.label" :hint="item.hint" />
        </div>
        <p class="mt-2 px-1 text-[13px] text-pretty text-mist">{{ group.note }}</p>
      </fieldset>
      <SubmitButton :loading="saving">Guardar</SubmitButton>
    </form>
  </BaseSheet>
</template>
