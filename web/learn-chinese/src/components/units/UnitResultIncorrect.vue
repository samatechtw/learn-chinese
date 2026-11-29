<template>
  <div key="incorrect" class="card result-card" @click="emit('goNext')">
    <div class="status-icon incorrect">✗</div>
    <div class="status-text incorrect-text">Not quite</div>
    <div class="answer-compare">
      <div class="compare-row">
        <div class="compare-label">Your answer</div>
        <div class="compare-value wrong">{{ wrongAnswer }}</div>
      </div>
      <div class="compare-row">
        <div class="compare-label">Correct answer</div>
        <div class="compare-value">{{ correctAnswer }}</div>
      </div>
    </div>
    <UnitAnswerReveal
      v-if="phraseInfo"
      small
      :phrase-info="phraseInfo"
      :auto-play="autoPlay"
    />
    <div v-else-if="question?.displayText" class="answer-reveal small">
      <div class="reveal-english">{{ question.displayText }}</div>
    </div>
    <div class="continue-hint">Tap to continue</div>
  </div>
</template>

<script lang="ts" setup>
import { IUnitPhrase, IUnitQuestion } from '@learn-chinese/types'
import UnitAnswerReveal from './UnitAnswerReveal.vue'

defineProps<{
  correctAnswer: string
  phraseInfo: IUnitPhrase | null
  question: IUnitQuestion | null
  wrongAnswer: string
  autoPlay?: boolean
}>()

const emit = defineEmits<{
  (e: 'goNext'): void
}>()
</script>
