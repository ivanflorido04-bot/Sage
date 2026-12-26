<script setup lang="ts">
import { useId, useTemplateRef, watch } from 'vue'

defineProps<{ title: string; subtitle?: string }>()
const open = defineModel<boolean>({ required: true })

const dialog = useTemplateRef('dialog')
const heading = useTemplateRef('heading')
const id = useId()

// <dialog> es una ventana del propio navegador: se cierra con Escape
// y no deja salir el foco del teclado mientras está abierta.
watch(open, (value) => {
  if (!value) {
    dialog.value?.close()
    return
  }
  dialog.value?.showModal()
  // El navegador marca el primer botón (la X). Si ningún campo pide el foco,
  // lo ponemos en el título, para que no salga un aro al abrir.
  if (!dialog.value?.querySelector('[autofocus]')) heading.value?.focus()
})
</script>

<template>
  <dialog ref="dialog" class="sheet text-white" :aria-labelledby="id" @close="open = false" @click.self="open = false">
    <div class="p-6 md:p-8">
      <header class="mb-6 flex items-start justify-between gap-4">
        <div class="min-w-0">
          <h2 :id="id" ref="heading" tabindex="-1" class="text-2xl leading-10 font-bold tracking-tight outline-none">{{ title }}</h2>
          <p v-if="subtitle" class="truncate text-sm text-mist">{{ subtitle }}</p>
        </div>
        <button
          type="button" aria-label="Cerrar"
          class="grid size-10 shrink-0 place-items-center rounded-full bg-white/8 text-mist transition-colors hover:bg-white/15"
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
/* En móvil sube desde abajo y flota, con el mismo margen a los lados y debajo. */
.sheet {
  --gap: 0.75rem;
  --bottom: max(var(--gap), env(safe-area-inset-bottom));
  position: fixed;
  inset: auto var(--gap) var(--bottom);
  width: auto;
  max-width: none;
  max-height: calc(100dvh - var(--gap) - var(--bottom));
  margin: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  background: #10241a;
  border: 1px solid rgb(255 255 255 / 0.12);
  border-radius: 2rem;

  /* Estado cerrado. allow-discrete permite animar también la salida. */
  opacity: 0;
  transform: translateY(calc(100% + var(--bottom)));
  transition:
    transform 420ms cubic-bezier(0.32, 0.72, 0, 1),
    opacity 250ms ease-out,
    overlay 420ms allow-discrete,
    display 420ms allow-discrete;
}
.sheet::backdrop {
  background: rgb(3 10 6 / 0.65);
  opacity: 0;
  transition:
    opacity 300ms ease-out,
    overlay 420ms allow-discrete,
    display 420ms allow-discrete;
}

.sheet[open] {
  opacity: 1;
  transform: none;
}
.sheet[open]::backdrop {
  opacity: 1;
}

/* Desde dónde empieza al abrirse. */
@starting-style {
  .sheet[open] {
    opacity: 0;
    transform: translateY(calc(100% + var(--bottom)));
  }
  .sheet[open]::backdrop {
    opacity: 0;
  }
}

/* En ordenador aparece en el centro, creciendo un poco. */
@media (min-width: 768px) {
  .sheet {
    inset: 0;
    width: 27rem;
    height: fit-content;
    margin: auto;
    transform: translateY(12px) scale(0.96);
    transition-duration: 300ms;
  }
  @starting-style {
    .sheet[open] {
      transform: translateY(12px) scale(0.96);
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .sheet,
  .sheet::backdrop {
    transition: none;
  }
}
</style>
