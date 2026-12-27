<script setup lang="ts">
import RulerInput from './RulerInput.vue'
import { useQuizStore } from '@/stores/quiz'

const quiz = useQuizStore()
</script>

<template>
  <div class="space-y-5">
    <RulerInput v-model="quiz.answers.height" class="item" label="Altura" unit="cm" :min="130" :max="215" />
    <RulerInput v-model="quiz.answers.weight" class="item" style="--i: 2" label="Peso" unit="kg" :min="35" :max="200" />
  </div>
</template>
