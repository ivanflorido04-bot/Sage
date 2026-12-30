<script setup lang="ts">
import { useId, useTemplateRef, watch } from 'vue'
import { useMorph } from '@/lib/useMorph'

defineProps<{ title: string; subtitle?: string; back?: boolean }>()
defineEmits<{ back: [] }>()
const open = defineModel<boolean>({ required: true })

const dialog = useTemplateRef('dialog')
const content = useTemplateRef('content')
const heading = useTemplateRef('heading')
const id = useId()
const morph = useMorph(() => dialog.value, () => content.value)

// <dialog> es una ventana del propio navegador: se cierra con Escape
// y no deja salir el foco del teclado mientras está abierta.
watch(open, (value) => {
  if (!value) {
    morph.close()
    return
  }
  morph.open()
  content.value?.scrollTo(0, 0)
  // El navegador marca el primer botón (la X). Si ningún campo pide el foco,
  // lo ponemos en el título, para que no salga un aro al abrir.
  if (!dialog.value?.querySelector('[autofocus]')) heading.value?.focus({ preventScroll: true })
}, { flush: 'post' }) // cuando ya está puesto el contenido nuevo, para medirlo bien

// Para las ventanas con varios pasos: quien la usa cambia el contenido y ella se adapta.
defineExpose({
  resize: async (update: () => Promise<void>) => {
    await morph.resize(update)
    const field = dialog.value?.querySelector<HTMLElement>('[autofocus]')
    ;(field ?? heading.value)?.focus()
    content.value?.scrollTo(0, 0)
  },
})

// El navegador la ha cerrado sin avisarnos: recogemos y lo apuntamos.
function onClose() {
  morph.finish()
  open.value = false
}
</script>

<template>
  <dialog
    ref="dialog" v-glass class="sheet glass text-white" :aria-labelledby="id"
    @cancel.prevent="open = false" @close="onClose" @click.self="open = false"
  >
    <div ref="content" class="content p-6 md:p-8">
      <header class="mb-6 flex items-start justify-between gap-4">
        <button
          v-if="back" type="button" aria-label="Volver" class="glass-button grid size-10 shrink-0 place-items-center rounded-full"
          @click="$emit('back')"
        >
          <svg viewBox="0 0 16 16" class="size-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 3 5 8l5 5" /></svg>
        </button>
        <div class="min-w-0 flex-1">
          <h2 :id="id" ref="heading" tabindex="-1" class="text-2xl leading-10 font-bold tracking-tight outline-none">{{ title }}</h2>
          <p v-if="subtitle" class="truncate text-sm text-mist">{{ subtitle }}</p>
        </div>
        <button
          type="button" aria-label="Cerrar"
          class="glass-button grid size-10 shrink-0 place-items-center rounded-full"
          @click="open = false"
        >
          <svg viewBox="0 0 16 16" class="size-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="m3 3 10 10M13 3 3 13" />
          </svg>
        </button>
      </header>
      <slot />
    </div>
  </dialog>
</template>

<style scoped>
/* En móvil flota abajo, con el mismo margen a los lados y debajo. */
.sheet {
  --gap: 0.75rem;
  --bottom: max(var(--gap), env(safe-area-inset-bottom));
  --blur: 20px;
  --tint: rgb(13 38 25 / var(--glass-sheet, 0.62));
  --rim: 0.5;
  position: fixed;
  inset: auto var(--gap) var(--bottom);
  width: auto;
  max-width: none;
  max-height: none;
  margin: 0;
  overflow: hidden;
  border-radius: 2rem;
}
.sheet[open] {
  display: flex;
  justify-content: center;
}
.content {
  flex: none;
  width: 100%;
  max-height: calc(100dvh - var(--gap) - var(--bottom));
  overflow-y: auto;
  overscroll-behavior: contain;
}

.sheet::backdrop {
  background: rgb(3 10 6 / 0.42);
  transition: opacity 380ms ease-out;
}
.sheet.closing::backdrop {
  opacity: 0;
}
@starting-style {
  .sheet[open]::backdrop {
    opacity: 0;
  }
}

/* En ordenador, en el centro. */
@media (min-width: 768px) {
  .sheet {
    inset: 0;
    width: 27rem;
    height: fit-content;
    margin: auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sheet::backdrop {
    transition: none;
  }
}
</style>
