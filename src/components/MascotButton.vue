<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue'
import MascotArt from './MascotArt.vue'
import { defaultChecklist, tasksFor } from '@/lib/checklist'
import { today } from '@/lib/dates'
import { look, reducedMotion } from '@/lib/look'
import { defaultMascot, moodFor, moodLabels } from '@/lib/mascot'
import { useDiaryStore } from '@/stores/diary'
import { useFoodsStore } from '@/stores/foods'

defineEmits<{ open: [] }>()

const diary = useDiaryStore()
const foods = useFoodsStore()
const art = useTemplateRef('art')

// La hora cuenta para saber si tiene hambre o sueño, así que la miramos cada minuto.
const now = ref(new Date())
const timer = setInterval(() => (now.value = new Date()), 60_000)
onBeforeUnmount(() => clearInterval(timer))

const mood = computed(() => {
  if (diary.loading || diary.failed || diary.selectedDay !== today()) return 'happy'
  const tasks = tasksFor(diary.checklist ?? defaultChecklist, diary.dayMeals, (name) => foods.all.find((food) => food.name === name))
  return moodFor(tasks, diary.dayMeals, now.value)
})

// Da un salto cuando apuntas algo. Si las comidas aparecen porque estaban cargando, no.
watch(
  () => [diary.selectedDay, diary.dayMeals.length, diary.loading] as const,
  ([day, count], [oldDay, oldCount, wasLoading]) => {
    now.value = new Date()
    if (day !== oldDay || count <= oldCount || wasLoading) return
    if (reducedMotion() || !look.mascot) return
    art.value?.animate(
      [
        { transform: 'none' },
        { transform: 'scale(1.1, 0.88)', offset: 0.18 },
        { transform: 'translateY(-16%) scale(0.96, 1.06)', offset: 0.45 },
        { transform: 'scale(1.08, 0.92)', offset: 0.75 },
        { transform: 'none' },
      ],
      { duration: 620, easing: 'ease-out' },
    )
  },
)
</script>

<template>
  <!-- El hueco está desde el principio: al llegar tu mascota no se mueve nada. -->
  <div class="size-22 shrink-0 md:size-26">
    <Transition name="arrive">
      <button
        v-if="diary.profileReady" type="button" class="mascot-button size-full cursor-pointer rounded-3xl"
        :aria-label="`Tu mascota ${moodLabels[mood]}. Cambiarla`"
        @click="$emit('open')"
      >
        <span ref="art" class="block size-full origin-bottom">
          <MascotArt :mascot="diary.mascot ?? defaultMascot" :mood="mood" class="size-full" />
        </span>
      </button>
    </Transition>
  </div>
</template>

<style scoped>
.mascot-button {
  transform-origin: bottom;
  transition: scale 520ms var(--spring-pop);
}
.mascot-button:active {
  scale: 1.08;
}
.arrive-enter-active {
  transition:
    opacity 260ms ease-out,
    scale 620ms var(--spring-pop);
}
.arrive-enter-from {
  opacity: 0;
  scale: 0.7;
}
@media (prefers-reduced-motion: reduce) {
  .mascot-button,
  .arrive-enter-active {
    transition: none;
  }
}
</style>
