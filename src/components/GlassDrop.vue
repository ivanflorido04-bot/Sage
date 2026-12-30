<script setup lang="ts">
import { computed, watch } from 'vue'
import { useSpring } from '@/lib/useSpring'

// El tirador de los interruptores y los deslizadores. Quieto es blanco. Al cogerlo crece, se sale de la barra
// y se vuelve una gota de cristal que dobla lo que tiene debajo.
// `speed` va en su propio ancho por segundo: con prisa se estira.
const props = defineProps<{ left: string; held: boolean; speed: number }>()

const REST = 0.57 // está hecha a su tamaño grande, para que el cristal salga nítido
const { value: grown, to } = useSpring(props.held ? 1 : 0, { stiffness: 420, damping: 24 })
watch(() => props.held, (held) => to(held ? 1 : 0))

const style = computed(() => {
  const size = REST + (1 - REST) * grown.value
  const stretch = Math.min(0.22, Math.abs(props.speed) * 0.02)
  return {
    left: props.left,
    '--solid': Math.max(0, 1 - grown.value * 1.6),
    transform: `translate(-50%, -50%) scale(${size * (1 + stretch)}, ${size * (1 - stretch * 0.6)})`,
  }
})
</script>

<template>
  <span v-glass.soft class="drop glass" :class="{ clear: grown > 0.02 }" :style="style" aria-hidden="true" />
</template>

<style scoped>
.drop {
  --veil: 0;
  --blur: 0.6px;
  --tint: rgb(255 255 255 / 0.12);
  --rim: 1;
  position: absolute;
  top: 50%;
  width: 64px;
  height: 42px;
  border-radius: 21px;
  box-shadow:
    inset 0 1px 7px rgb(255 255 255 / 0.32),
    inset 0 -5px 10px rgb(255 255 255 / 0.1),
    0 6px 18px rgb(0 0 0 / 0.38);
  pointer-events: none;
}
/* El color de debajo se ve tal cual, sin avivarlo como en las ventanas. */
.drop.clear {
  -webkit-backdrop-filter: blur(2px);
  backdrop-filter: blur(var(--blur)) var(--lens,) brightness(1.08);
}
/* Quieta no necesita doblar nada, porque la tapa el blanco. */
.drop:not(.clear) {
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
}
.drop::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 3;
  border-radius: inherit;
  background: white;
  opacity: var(--solid);
}
</style>
