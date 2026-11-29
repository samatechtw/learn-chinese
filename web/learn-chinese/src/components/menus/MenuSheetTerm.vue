<template>
  <button
    v-if="interactive"
    type="button"
    class="sheet-term interactive"
    :class="{ active }"
    :title="term.en"
    @click="emit('tap')"
  >
    <span class="term-text">{{ text ?? term.zh }}</span>
    <span v-if="showPinyin" class="term-pinyin">{{
      showReading(term.pinyin, store.menu.reading.value)
    }}</span>
    <span v-if="showEnglish" class="term-english">{{ shortEnglish }}</span>
  </button>
  <span v-else class="sheet-term">
    <span class="term-text">{{ text ?? term.zh }}</span>
  </span>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { store } from '@learn-chinese/store'
import { IMenuTerm } from '@learn-chinese/types'
import { showReading } from '@learn-chinese/util/menus/menu-reading'

// One printed item on the sheet. In explore mode it's a button, optionally
// annotated with pinyin / English underneath (like ruby text).
const props = defineProps<{
  term: IMenuTerm
  // What's printed, when it differs from the term (a price's digits, "(大)")
  text?: string
  interactive?: boolean
  active?: boolean
  showPinyin?: boolean
  showEnglish?: boolean
}>()

const emit = defineEmits<{
  (e: 'tap'): void
}>()

// Annotations are cramped: "bowl (measure word)" → "bowl"
const shortEnglish = computed(() => props.term.en.split(/ \(|, /)[0])
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.sheet-term {
  display: inline-flex;
  flex-direction: column;
  align-items: inherit;
  vertical-align: top;
  font: inherit;
  color: inherit;
  letter-spacing: inherit;
  text-align: inherit;
  background: none;
  border: none;
  padding: 0;
  margin: 0;
}
.interactive {
  cursor: pointer;
  border-radius: 4px;
  padding: 0 2px;
  margin: 0 -2px;
  transition:
    background-color 0.12s ease,
    box-shadow 0.12s ease;
  &:hover {
    background: var(--accent-soft);
  }
  &.active {
    background: var(--accent-soft);
    box-shadow: 0 0 0 2px var(--accent);
  }
}
.term-text {
  white-space: nowrap;
}
.term-pinyin,
.term-english {
  @mixin text 11px;
  letter-spacing: 0;
  line-height: 1.25;
  white-space: normal;
}
.term-pinyin {
  color: var(--accent);
}
.term-english {
  color: $text2;
  font-style: italic;
}
</style>
