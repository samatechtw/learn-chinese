<template>
  <div class="card active-card sheet-card">
    <div class="question-type-badge">{{ questionTypeLabel }}</div>
    <div class="hunt-prompt" :lang="promptZh ? 'zh-Hant' : undefined">
      {{ question.displayText }}
    </div>
    <MenuSheet :menu="menu" mode="select" @select="emit('submitAnswer', $event)" />
    <MenuQuestionBar>
      <span class="bar-prompt" :lang="promptZh ? 'zh-Hant' : undefined">
        {{ question.displayText }}
      </span>
    </MenuQuestionBar>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { IMenu, IMenuQuestion } from '@learn-chinese/types'
import { isLookupChar } from '@learn-chinese/util/phrases'
import MenuQuestionBar from './MenuQuestionBar.vue'
import MenuSheet from './MenuSheet.vue'

// Menu hunt: find the answer on the sheet and tap its cell.
const props = defineProps<{
  menu: IMenu
  question: IMenuQuestion
  questionTypeLabel: string
}>()

const emit = defineEmits<{
  (e: 'submitAnswer', answer: string): void
}>()

const promptZh = computed(() =>
  Array.from(props.question.displayText ?? '').some(isLookupChar),
)
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.hunt-prompt {
  @mixin title 26px;
  color: $text1;
}
.bar-prompt {
  @mixin title 18px;
  color: var(--accent-ink);
  text-align: center;
}
</style>
