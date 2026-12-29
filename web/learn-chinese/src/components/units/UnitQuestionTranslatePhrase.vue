<template>
  <div class="card active-card">
    <div class="question-type-badge">{{ questionTypeLabel }}</div>
    <div
      class="question-text"
      :class="{ latin: !displayZh }"
      :lang="displayZh ? 'zh-Hant' : undefined"
    >
      {{ question.displayText }}
    </div>
    <AudioButton
      title="Play phrase"
      v-if="question.audioText"
      :text="question.audioText"
      :auto-play="question.autoPlay"
    />
    <div class="options-grid">
      <button
        v-for="opt in question.options"
        :key="opt"
        class="option-btn"
        :class="{ 'chinese-opt': question.optionsZh }"
        :lang="question.optionsZh ? 'zh-Hant' : undefined"
        @click="emit('submitAnswer', opt)"
      >
        {{ opt }}
      </button>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { IUnitQuestion } from '@learn-chinese/types'
import { AudioButton } from '@learn-chinese/components/widgets'
import { isLookupChar } from '@learn-chinese/util/phrases'

const props = defineProps<{
  question: IUnitQuestion
  questionTypeLabel: string
}>()

const emit = defineEmits<{
  (e: 'submitAnswer', answer: string): void
}>()

// Chinese prompts render large; English or digit prompts render smaller
const displayZh = computed(() =>
  Array.from(props.question.displayText ?? '').some(isLookupChar),
)
</script>
