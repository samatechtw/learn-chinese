<template>
  <div class="review" role="status">
    <div class="pronunciation">
      <span lang="zh-Hant">{{ word.reading }}</span>
      <span>{{ pinyin }}</span>
    </div>
    <div v-if="meaning" class="meaning">{{ meaning }}</div>
    <div class="feedback">
      <strong>✓ {{ ts('correct') }} ({{ questionTime }}s)</strong>
      <span>{{ ts('zhuyin.next') }}</span>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { store } from '@learn-chinese/store'
import { roundTime } from '@frontend/util/misc'
import type { Word } from '@learn-chinese/util/word-lists'
import { wordMeaning } from '@learn-chinese/util/word-meanings'
import { ts } from '@frontend/i18n'

const props = defineProps<{ word: Word; pinyin: string }>()
const meaning = computed(() => wordMeaning(props.word))

const questionTime = computed(() =>
  roundTime(store.typing.state.value?.questionTime ?? 0),
)
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.review {
  @mixin title-regular 18px;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
}
.pronunciation {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 18px;
  color: #50657c;
  span:first-child {
    font-size: 24px;
    color: $color2;
  }
}
.meaning {
  line-height: 1.35;
  text-wrap: balance;
}
.feedback {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin-top: auto;
  border-top: 1px solid $border1;
  padding-top: 12px;
  font-size: 14px;
  color: #586b80;
  strong {
    color: #137452;
  }
  @media (max-width: 480px) {
    flex-direction: column;
  }
}
</style>
