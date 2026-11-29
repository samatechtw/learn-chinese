<template>
  <div class="reading-toggle" role="group" aria-label="Show pronunciation as">
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      class="reading-option"
      lang="zh-Hant"
      :aria-pressed="reading === option.value"
      :title="option.title"
      @click="store.menu.setReading(option.value)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { store } from '@learn-chinese/store'
import { MenuReading } from '@learn-chinese/types'

// Pinyin or 注音 for every pronunciation in the menu module (remembered)
const reading = computed(() => store.menu.reading.value)

const options: { value: MenuReading; label: string; title: string }[] = [
  { value: 'pinyin', label: '拼音', title: 'Show pinyin' },
  { value: 'zhuyin', label: '注音', title: 'Show zhuyin (bopomofo)' },
]
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.reading-toggle {
  display: inline-flex;
}
.reading-option {
  @mixin pill-button;
  padding: 6px 12px;
  &:first-child {
    border-radius: 999px 0 0 999px;
  }
  &:last-child {
    border-left: none;
    border-radius: 0 999px 999px 0;
  }
}
</style>
