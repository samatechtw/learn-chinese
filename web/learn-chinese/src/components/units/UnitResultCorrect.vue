<template>
  <div key="correct" class="card result-card" @click="emit('goNext')">
    <div class="status-icon correct">✓</div>
    <div class="status-text correct-text">Correct!</div>
    <UnitAnswerReveal v-if="phraseInfo" :phrase-info="phraseInfo" :auto-play="autoPlay" />
    <div class="continue-hint">Tap to continue</div>
  </div>
</template>

<script lang="ts" setup>
import { IUnitPhrase } from '@learn-chinese/types'
import UnitAnswerReveal from './UnitAnswerReveal.vue'

defineProps<{
  phraseInfo: IUnitPhrase | null
  autoPlay?: boolean
}>()

const emit = defineEmits<{
  (e: 'goNext'): void
}>()
</script>
