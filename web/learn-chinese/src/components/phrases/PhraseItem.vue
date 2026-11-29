<template>
  <!-- Standard card: hanzi (with per-char dictionary lookup), pinyin, english. -->
  <div v-if="!flashcardEnabled" class="phrase-item">
    <div class="phrase-top">
      <div class="hanzi" lang="zh-Hant">
        <template v-for="(char, i) in chars" :key="i">
          <button
            v-if="char.lookup"
            type="button"
            class="char"
            :title="`Look up ${char.value}`"
            @click="openDictionary?.(char.value)"
          >
            {{ char.value }}
          </button>
          <span v-else class="punct">{{ char.value }}</span>
        </template>
      </div>
      <AudioButton :text="spoken" :title="`Play ${phrase.zh}`" :auto-play="autoPlay" />
    </div>
    <div class="pinyin">{{ phrase.pinyin }}</div>
    <div class="english">{{ phrase.en }}</div>
    <slot />
  </div>

  <!-- Flashcard: Chinese on the front, English on the back, click to flip. -->
  <div
    v-else
    class="phrase-item flashcard"
    :class="{ flipped }"
    role="button"
    tabindex="0"
    :aria-label="
      flipped
        ? `Showing English for ${phrase.zh}. Activate to show Chinese.`
        : `Showing Chinese ${phrase.zh}. Activate to reveal English.`
    "
    @click="flip"
    @keydown.enter.prevent="flip"
    @keydown.space.prevent="flip"
  >
    <div class="flashcard-inner">
      <div class="face front">
        <div class="flash-hanzi" lang="zh-Hant">
          <template v-for="(char, i) in chars" :key="i">
            <button
              v-if="char.lookup"
              type="button"
              class="char"
              :title="`Look up ${char.value}`"
              @click.stop="openDictionary?.(char.value)"
              @keydown.enter.stop
              @keydown.space.stop
            >
              {{ char.value }}
            </button>
            <span v-else class="punct">{{ char.value }}</span>
          </template>
        </div>
        <div v-if="showPinyin" class="flash-pinyin">{{ phrase.pinyin }}</div>
      </div>
      <div class="face back">
        <div class="flash-english">{{ phrase.en }}</div>
      </div>
    </div>
    <AudioButton class="flashcard-audio" :text="spoken" :title="`Play ${phrase.zh}`" />
  </div>
</template>

<script lang="ts" setup>
import { computed, inject, ref, watch } from 'vue'
import { IPhrase } from '@learn-chinese/types'
import { AudioButton } from '@learn-chinese/components/widgets'
import { isLookupChar } from '@learn-chinese/util/phrases'
import { DictionaryKey } from './dictionary-key'
import { FlashcardKey } from './flashcard-key'

// The default slot adds content under the English (e.g. a menu term's parts and note).
// `autoPlay` speaks the phrase when the card appears (learn cards).
const props = defineProps<{
  phrase: IPhrase
  autoPlay?: boolean
}>()

const openDictionary = inject(DictionaryKey, undefined)
const flashcard = inject(FlashcardKey, undefined)

// Per-card flip state: false = Chinese (front), true = English (back).
const flipped = ref(false)

const flashcardEnabled = computed(() => !!flashcard?.enabled)
const showPinyin = computed(() => !!flashcard?.showPinyin)

const flip = () => {
  flipped.value = !flipped.value
}

// React to the header "Show Chinese / Show English" buttons.
watch(
  () => flashcard?.flipAllToken,
  () => {
    if (flashcard) {
      flipped.value = flashcard.flipAllTo
    }
  },
)

// Always start a fresh flashcard session on the Chinese side.
watch(
  () => flashcard?.enabled,
  (enabled) => {
    if (enabled) {
      flipped.value = false
    }
  },
)

const chars = computed(() =>
  Array.from(props.phrase.zh).map((value) => ({
    value,
    lookup: isLookupChar(value),
  })),
)

const spoken = computed(() => props.phrase.audio ?? props.phrase.zh)
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.phrase-item {
  @mixin surface-card;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 16px;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease;
}
.phrase-item:hover {
  border-color: var(--accent-light);
  box-shadow: 0 12px 26px rgba(15, 76, 117, 0.12);
}
.phrase-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}
.hanzi {
  @mixin title 27px;
  color: $color1;
  line-height: 1.25;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}
.char {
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
.char:hover {
  color: var(--accent);
  background: var(--accent-soft);
}
.punct {
  padding: 0 1px;
  color: $color1;
}
.pinyin {
  @mixin text 14px;
  color: var(--accent);
}
.english {
  @mixin text 15px;
  color: $text1;
}

/* Flashcard mode */
.phrase-item.flashcard {
  position: relative;
  min-height: 132px;
  padding: 0;
  perspective: 1200px;
  cursor: pointer;
}
.phrase-item.flashcard:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.flashcard-inner {
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
  transition: transform 0.5s cubic-bezier(0.22, 0.61, 0.36, 1);
}
.phrase-item.flashcard.flipped .flashcard-inner {
  transform: rotateY(180deg);
}
.face {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 18px 44px;
  border-radius: 14px;
  text-align: center;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.face.back {
  transform: rotateY(180deg);
}
.flash-hanzi {
  @mixin title 30px;
  color: $color1;
  line-height: 1.25;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
}
.flash-english {
  @mixin text 18px;
  color: $text1;
}
.flash-pinyin {
  @mixin text 14px;
  color: var(--accent);
}
.flashcard-audio {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 1;
}
</style>
