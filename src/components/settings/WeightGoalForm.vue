<script setup lang="ts">
import { computed, ref } from 'vue'
import FormError from '../FormError.vue'
import SubmitButton from '../SubmitButton.vue'
import RulerInput from '../quiz/RulerInput.vue'
import { restoreAnswers } from '@/lib/quiz'
import { useSave } from '@/lib/useSave'
import { lowestGoal, MAX_KG, MIN_KG } from '@/lib/weight'
import { useDiaryStore } from '@/stores/diary'
import { useWeightStore } from '@/stores/weight'

const emit = defineEmits<{ done: [] }>()

const diary = useDiaryStore()
const weight = useWeightStore()
const { busy, error, save } = useSave()

// La meta no baja de un peso sano para tu altura.
const answers = computed(() => (diary.quiz ? restoreAnswers(diary.quiz.answers) : null))
const lowest = computed(() => (answers.value ? Math.max(MIN_KG, lowestGoal(answers.value.height)) : 40))
const goal = ref(Math.max(lowest.value, Math.round(diary.weightGoal ?? weight.latest?.kg ?? answers.value?.weight ?? 70)))

const store = (value: number | null) => save(async () => {
  await diary.saveWeightGoal(value)
  emit('done')
})
</script>

<template>
  <form class="space-y-5" novalidate @submit.prevent="store(goal)">
    <RulerInput v-model="goal" label="Quiero llegar a" unit="kg" :min="lowest" :max="MAX_KG" />
    <p class="text-center text-sm text-pretty text-mist">Solo es una línea en tu gráfico. No cambia tus calorías.</p>
    <FormError :message="error" />
    <SubmitButton :loading="busy">Guardar meta</SubmitButton>
    <button v-if="diary.weightGoal" type="button" :disabled="busy" class="-mt-2 h-11 w-full rounded-full font-semibold text-coral transition-colors hover:bg-white/8" @click="store(null)">Quitar meta</button>
  </form>
</template>
