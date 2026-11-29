<template>
  <PhraseItem
    :phrase="shown"
    :auto-play="autoPlay"
    class="menu-term-card"
    :class="{ large }"
  >
    <div v-if="parts.length" class="parts">
      <template v-for="(part, i) in parts" :key="part.id">
        <span v-if="i" class="plus" aria-hidden="true">+</span>
        <button
          type="button"
          class="part-chip"
          :title="`${part.en}: tap to hear it`"
          @click.stop="playChineseAudio(termAudio(part))"
        >
          <span class="part-zh" lang="zh-Hant">{{ part.zh }}</span>
          <span class="part-pinyin">{{ showReading(part.pinyin, reading) }}</span>
        </button>
      </template>
    </div>
    <p v-if="term.note" class="note">{{ term.note }}</p>
    <div v-if="term.bonus" class="bonus-tag">Not printed on this sheet</div>
  </PhraseItem>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { IMenu, IMenuTerm } from '@learn-chinese/types'
import { store } from '@learn-chinese/store'
import { findTerm, showReading, termAudio } from '@learn-chinese/util/menus'
import { playChineseAudio } from '@learn-chinese/util/speech'
import PhraseItem from '../phrases/PhraseItem.vue'

// A menu term as a learn card: PhraseItem (characters open the dictionary, 🔊, pinyin,
// English) plus the parts it's built from, each tappable to hear it, and its note.
const props = defineProps<{
  menu: IMenu
  term: IMenuTerm
  large?: boolean
  autoPlay?: boolean
}>()

const reading = computed(() => store.menu.reading.value)
// PhraseItem shows `pinyin`, so swap in the chosen reading
const shown = computed(() => ({
  ...props.term,
  pinyin: showReading(props.term.pinyin, reading.value),
}))
const parts = computed(() =>
  (props.term.parts ?? []).map((id) => findTerm(props.menu, id)),
)
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.menu-term-card.large {
  padding: 20px 22px;
  gap: 8px;
  :deep(.hanzi) {
    font-size: 44px;
  }
  :deep(.pinyin) {
    font-size: 17px;
  }
  :deep(.english) {
    font-size: 17px;
  }
}
@media (max-width: 540px) {
  .menu-term-card.large {
    padding: 16px;
    :deep(.hanzi) {
      font-size: 34px;
    }
  }
}
.parts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
}
.plus {
  @mixin title-regular 14px;
  color: $text3;
}
.part-chip {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  padding: 4px 10px;
  border-radius: 10px;
  border: 1px solid var(--accent-line);
  background: var(--accent-wash);
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;
  &:hover {
    background: white;
    border-color: var(--accent-light);
  }
}
.part-zh {
  @mixin title 18px;
  color: $color1;
}
.part-pinyin {
  @mixin text 12px;
  color: var(--accent);
  line-height: 1.2;
}
.note {
  @mixin text 14px;
  color: $text2;
  margin: 6px 0 0;
  padding-top: 8px;
  border-top: 1px dashed var(--accent-line);
}
.bonus-tag {
  @mixin title-regular 12px;
  align-self: flex-start;
  color: var(--accent-deep);
  background: var(--accent-soft);
  border-radius: 999px;
  padding: 3px 10px;
}
</style>
