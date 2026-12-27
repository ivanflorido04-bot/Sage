<script setup lang="ts">
import RulerInput from './RulerInput.vue'
import { sexes } from '@/lib/quiz'
import { useQuizStore } from '@/stores/quiz'

const quiz = useQuizStore()
</script>

<template>
  <div>
    <div class="grid grid-cols-[1fr_1fr_1.3fr] gap-2">
      <label v-for="(sex, i) in sexes" :key="sex.id" class="item choice justify-center px-1.5! text-center text-[15px]" :style="{ '--i': i }">
        <input v-model="quiz.answers.sex" class="sr-only" type="radio" name="sex" :value="sex.id" />
        {{ sex.label }}
      </label>
    </div>
    <RulerInput v-model="quiz.answers.age" class="item mt-6" style="--i: 3" label="Tu edad" unit="años" :min="16" :max="90" />
  </div>
</template>
