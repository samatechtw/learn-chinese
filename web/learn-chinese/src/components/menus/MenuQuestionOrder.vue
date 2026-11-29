<template>
  <div class="card active-card sheet-card">
    <div class="question-type-badge">{{ questionTypeLabel }}</div>
    <div class="order-help">
      {{
        step === 'mark'
          ? 'Listen to the order, then tap 數量 on each row to write the quantity.'
          : 'Add up the 小計 column.'
      }}
    </div>
    <MenuSheet v-model:quantities="quantities" :menu="menu" mode="order" />
    <MenuQuestionBar>
      <AudioButton
        :text="order.audio"
        :label="step === 'mark' ? 'Play' : undefined"
        title="Play the order"
        auto-play
      />
      <template v-if="step === 'mark'">
        <span class="bar-hint">{{ marked }} marked</span>
        <button
          type="button"
          class="submit-btn"
          :disabled="!marked"
          @click="step = 'total'"
        >
          Done
        </button>
      </template>
      <template v-else>
        <span class="bar-question" lang="zh-Hant">總計多少？</span>
        <div class="total-options">
          <button
            v-for="total in order.totalOptions"
            :key="total"
            type="button"
            class="option-btn total-btn"
            @click="submit(total)"
          >
            {{ priceLabel(total) }}
          </button>
        </div>
        <button type="button" class="skip-btn" @click="step = 'mark'">
          ← Quantities
        </button>
      </template>
    </MenuQuestionBar>
  </div>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { IMenu, IMenuQuestion } from '@learn-chinese/types'
import { AudioButton } from '@learn-chinese/components/widgets'
import { formatOrderAnswer, priceLabel } from '@learn-chinese/util/menus'
import MenuQuestionBar from './MenuQuestionBar.vue'
import MenuSheet from './MenuSheet.vue'

// Take the order: hear it, mark 數量 on the sheet (小計 fills in), then pick 總計.
// The answer is the marked order plus the total, in formatOrderAnswer's form, so a
// wrong quantity or a wrong sum both show up on the result card.
const props = defineProps<{
  menu: IMenu
  question: IMenuQuestion
  questionTypeLabel: string
}>()

const emit = defineEmits<{
  (e: 'submitAnswer', answer: string): void
}>()

const order = computed(() => props.question.order!)
const step = ref<'mark' | 'total'>('mark')
const quantities = ref<Record<string, number>>({})

const marked = computed(() => Object.values(quantities.value).filter((q) => q > 0).length)

const submit = (total: number) => {
  emit('submitAnswer', formatOrderAnswer(props.menu, quantities.value, total))
}
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.order-help {
  @mixin text 15px;
  color: $text2;
  max-width: 460px;
}
.bar-hint {
  @mixin title-regular 14px;
  color: $text2;
}
.bar-question {
  @mixin title 18px;
  color: var(--accent-ink);
}
.total-options {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}
.lesson-scope .total-btn {
  @mixin title 17px;
  min-height: 0;
  padding: 10px 14px;
  border-radius: 12px;
}
.lesson-scope .skip-btn {
  margin-top: 0;
}
</style>
