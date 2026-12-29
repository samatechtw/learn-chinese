<template>
  <div class="card active-card">
    <div class="question-type-badge">{{ questionTypeLabel }}</div>
    <div class="listen-prompt">Listen and choose what you hear</div>
    <div v-if="question.displayText" class="listen-pinyin">
      {{ question.displayText }}
    </div>
    <AudioButton
      title="Play phrase"
      size="lg"
      label="Play"
      :text="question.audioText ?? ''"
      :auto-play="question.autoPlay"
    />
    <div class="options-grid">
      <button
        v-for="opt in question.options"
        :key="opt"
        class="option-btn chinese-opt"
        lang="zh-Hant"
        @click="emit('submitAnswer', opt)"
      >
        {{ opt }}
      </button>
    </div>
    <button v-if="question.skippable" class="skip-btn" @click="emit('skipQuestion')">
      Skip
    </button>
  </div>
</template>

<script lang="ts" setup>
import { IUnitQuestion } from '@learn-chinese/types'
import { AudioButton } from '@learn-chinese/components/widgets'

// displayText (the pinyin) is optional: leave it out when it would give the answer away
defineProps<{
  question: IUnitQuestion
  questionTypeLabel: string
}>()

const emit = defineEmits<{
  (e: 'skipQuestion'): void
  (e: 'submitAnswer', answer: string): void
}>()
</script>
