<script setup lang="ts">
import { reactive, ref, useTemplateRef, watch } from 'vue'
import BaseSheet from './BaseSheet.vue'
import FormError from './FormError.vue'
import GlassTabs from './GlassTabs.vue'
import MascotArt from './MascotArt.vue'
import SubmitButton from './SubmitButton.vue'
import { animals, builds, colors, defaultMascot, extras, naturalColor, type Mascot } from '@/lib/mascot'
import { useDiaryStore } from '@/stores/diary'

const open = defineModel<boolean>({ required: true })

const diary = useDiaryStore()
const draft = reactive<Mascot>({ ...defaultMascot })
const preview = useTemplateRef('preview')
const saving = ref(false)
const formError = ref('')

watch(open, (value) => {
  if (!value) return
  formError.value = ''
  Object.assign(draft, diary.mascot ?? defaultMascot)
})

// Cada cambio se nota con un pequeño rebote.
watch(draft, () => {
  if (!open.value || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  preview.value?.animate([{ transform: 'scale(1.05, 0.93)' }, { transform: 'scale(0.98, 1.03)', offset: 0.45 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' })
})

// Mientras lleve su color natural, cambia con el animal. Si has elegido otro, se respeta.
function pick(animal: Mascot['animal']) {
  if (draft.color === naturalColor[draft.animal]) draft.color = naturalColor[animal]
  draft.animal = animal
}

async function submit() {
  if (saving.value) return
  saving.value = true
  formError.value = ''
  try {
    await diary.saveMascot({ ...draft })
    open.value = false
  } catch {
    formError.value = 'No se ha podido guardar. Comprueba tu conexión y prueba otra vez.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseSheet v-model="open" title="Tu mascota">
    <form class="space-y-5" @submit.prevent="submit">
      <FormError :message="formError" />
      <div class="stage -mt-2 grid place-items-center rounded-3xl py-2">
        <div ref="preview" class="origin-bottom"><MascotArt :mascot="draft" class="size-40" /></div>
      </div>

      <fieldset>
        <legend class="sr-only">Animal</legend>
        <div class="grid grid-cols-4 gap-2">
          <label
            v-for="{ id, label } in animals" :key="id"
            class="choice glass-button min-w-0 cursor-pointer rounded-2xl px-1 pt-1.5 pb-2 text-center text-[13px] font-semibold"
            :class="{ chosen: draft.animal === id }"
          >
            <input type="radio" name="mascot-animal" class="sr-only" :value="id" :checked="draft.animal === id" @change="pick(id)" />
            <MascotArt :mascot="{ animal: id, color: naturalColor[id], build: draft.build, extra: 'none' }" still class="mx-auto mb-0.5 aspect-square w-full max-w-16" />
            {{ label }}
          </label>
        </div>
      </fieldset>

      <fieldset>
        <legend class="mb-1 text-sm font-semibold text-mist">Color</legend>
        <div class="grid grid-cols-7">
          <label v-for="{ id, label, base } in colors" :key="id" class="swatch grid h-11 cursor-pointer place-items-center" :title="label">
            <input v-model="draft.color" type="radio" name="mascot-color" class="sr-only" :value="id" :aria-label="label" />
            <span class="size-7 rounded-full" :style="{ backgroundColor: base }" />
          </label>
        </div>
      </fieldset>

      <GlassTabs v-model="draft.build" label="Fuerza" :options="[...builds]" />

      <fieldset>
        <legend class="mb-2 text-sm font-semibold text-mist">Accesorio</legend>
        <div class="grid grid-cols-3 gap-2">
          <label
            v-for="{ id, label } in extras" :key="id"
            class="choice glass-button grid h-11 min-w-0 cursor-pointer place-items-center rounded-full text-sm font-semibold"
            :class="{ chosen: draft.extra === id }"
          >
            <input v-model="draft.extra" type="radio" name="mascot-extra" class="sr-only" :value="id" />
            {{ label }}
          </label>
        </div>
      </fieldset>

      <SubmitButton :loading="saving">Guardar</SubmitButton>
    </form>
  </BaseSheet>
</template>

<style scoped>
/* Una luz suave detrás, como la del panel. */
.stage {
  background: radial-gradient(closest-side, rgb(201 226 101 / 0.2), transparent);
}

.choice {
  --grow: 1.04;
  color: var(--color-mist);
}
.choice.chosen {
  --rim: 0.95;
  --tint: rgb(201 226 101 / 0.24);
  color: #fff;
}
.choice:has(:focus-visible),
.swatch :focus-visible + span {
  outline: 2px solid var(--color-lime);
  outline-offset: 2px;
}

.swatch span {
  box-shadow:
    inset 0 1px 4px rgb(255 255 255 / 0.7),
    inset 0 -3px 6px rgb(0 0 0 / 0.14);
  transition:
    scale 420ms var(--spring-pop),
    box-shadow 200ms;
}
.swatch :checked + span {
  scale: 1.08;
  box-shadow:
    inset 0 1px 4px rgb(255 255 255 / 0.7),
    0 0 0 2px #17301f,
    0 0 0 4px var(--color-lime);
}
@media (prefers-reduced-motion: reduce) {
  .swatch span {
    transition: none;
  }
}
</style>
