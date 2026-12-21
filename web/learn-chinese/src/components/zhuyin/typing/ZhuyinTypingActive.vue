<template>
  <div class="response">
    <div class="input-view f-center" aria-live="polite">
      <div v-for="item in entry" class="char" :class="{ correct: item.correct }">
        {{ item.s }}
      </div>
      <div v-if="hint" class="char char-hint">
        {{ hint }}
      </div>
      <div v-if="!hint && entry.length === 0" class="placeholder">
        {{ ts('answer') }}
      </div>
    </div>
    <div class="controls">
      <AppButton
        :text="showPinyin ? pinyin : ts('zhuyin.pinyin')"
        :aria-label="showPinyin ? ts('zhuyin.hide_pinyin') : undefined"
        :aria-pressed="showPinyin"
        @click="store.typing.setTyping({ showPinyin: !showPinyin })"
      />
      <AppButton
        :text="ts('hint')"
        :aria-pressed="!!hint"
        @click="emit('showHint', !hint)"
      />
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { ITypingEntry } from '@frontend/types'
import { ts } from '@frontend/i18n'
import { AppButton } from '@frontend/components/widgets'
import { store } from '@learn-chinese/store'

const { hint } = defineProps<{
  entry: ITypingEntry[]
  pinyin: string
  hint: string | undefined
}>()
const emit = defineEmits<{
  (e: 'showHint', show: boolean): void
}>()

const showPinyin = computed(() => !!store.typing.state.value?.showPinyin)
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.response {
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  justify-items: center;
}
.placeholder {
  @mixin title-regular 20px;
  color: #65748a;
}
.char {
  @mixin title-regular 30px;
  color: $incorrect;
  &.correct {
    color: #137452;
  }
}
.char-hint {
  color: #65748a;
}
.input-view {
  flex-wrap: wrap;
  min-height: 58px;
  padding: 6px;
  border: 1px solid #cad9e7;
  border-radius: 12px;
  width: 100%;
  max-width: 400px;
  background: #fafbfc;
}
.controls {
  display: flex;
  max-width: 100%;
  gap: 10px;
  button {
    min-width: 0;
    overflow-wrap: anywhere;
    font-size: 14px;
    min-height: 38px;
    &:last-child {
      flex: none;
    }
  }
}
</style>
