<template>
  <span lang="zh-Hant">
    <template v-for="(char, i) in Array.from(text)" :key="i">
      <button
        v-if="openDictionary && isLookupChar(char)"
        type="button"
        :title="`${ts('zhuyin.look_up')} ${char}`"
        :aria-label="`${ts('zhuyin.look_up')} ${char}`"
        @click.stop="openDictionary(char)"
        @keydown.enter.stop
        @keydown.space.stop
      >
        {{ char }}
      </button>
      <span v-else>{{ char }}</span>
    </template>
  </span>
</template>

<script lang="ts" setup>
import { inject } from 'vue'
import { ts } from '@frontend/i18n'
import { isLookupChar } from '@learn-chinese/util/phrases'
import { DictionaryKey } from './dictionary'

defineProps<{ text: string }>()
const openDictionary = inject(DictionaryKey, undefined)
</script>

<style lang="postcss" scoped>
button {
  font: inherit;
  color: inherit;
  background: none;
  border: none;
  padding: 0 1px;
  margin: 0;
  cursor: pointer;
  border-radius: 4px;
  transition:
    color 0.12s ease,
    background-color 0.12s ease;
}
button:hover,
button:focus-visible {
  color: var(--accent);
  background: var(--accent-soft);
}
</style>
