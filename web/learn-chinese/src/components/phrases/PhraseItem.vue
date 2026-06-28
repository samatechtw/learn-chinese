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
      <button
        type="button"
        class="audio-btn"
        :class="{ playing: isPlaying }"
        :title="`Play ${phrase.zh}`"
        :disabled="isPlaying"
        @click="play"
      >
        <Spinner v-if="isPlaying" :size="14" color="#3282b8" />
        <Sound v-else class="audio-icon" />
      </button>
    </div>
    <div class="pinyin">{{ phrase.pinyin }}</div>
    <div class="english">{{ phrase.en }}</div>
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
    <button
      type="button"
      class="audio-btn flashcard-audio"
      :class="{ playing: isPlaying }"
      :title="`Play ${phrase.zh}`"
      :disabled="isPlaying"
      @click.stop="play"
      @keydown.enter.stop
      @keydown.space.stop
    >
      <Spinner v-if="isPlaying" :size="14" color="#3282b8" />
      <Sound v-else class="audio-icon" />
    </button>
  </div>
</template>

<script lang="ts" setup>
import { computed, inject, ref, watch } from 'vue'
import { Spinner } from '@frontend/components/widgets'
import { Sound } from '@frontend/components/svg'
import { IPhrase } from '@learn-chinese/types'
import { isLookupChar } from '@learn-chinese/util/phrases'
import { playChineseAudio } from '@learn-chinese/util/speech'
import { DictionaryKey } from './dictionary-key'
import { FlashcardKey } from './flashcard-key'

const props = defineProps<{
  phrase: IPhrase
}>()

const openDictionary = inject(DictionaryKey, undefined)
const flashcard = inject(FlashcardKey, undefined)

const isPlaying = ref(false)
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

const play = async () => {
  if (isPlaying.value) {
    return
  }
  isPlaying.value = true
  try {
    await playChineseAudio(props.phrase.zh)
  } finally {
    isPlaying.value = false
  }
}
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.phrase-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px 16px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(50, 130, 184, 0.16);
  box-shadow: 0 6px 18px rgba(15, 76, 117, 0.06);
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease;
}
.phrase-item:hover {
  border-color: rgba(50, 130, 184, 0.32);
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
  color: $color3;
  background: rgba(50, 130, 184, 0.12);
}
.punct {
  padding: 0 1px;
  color: $color1;
}
.audio-btn {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid rgba(50, 130, 184, 0.18);
  background: rgba(238, 247, 255, 0.7);
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    transform 0.15s ease,
    box-shadow 0.15s ease;
}
.audio-btn:disabled {
  cursor: default;
}
.audio-btn:hover:not(:disabled) {
  background: #ffffff;
  transform: translateY(-1px);
  box-shadow: 0 6px 14px rgba(50, 130, 184, 0.22);
}
.audio-btn.playing {
  background: #ffffff;
}
.audio-icon {
  width: 18px;
  height: 18px;
  display: block;
}
.pinyin {
  @mixin text 14px;
  color: $color3;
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
  outline: 2px solid $color3;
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
  color: $color3;
}
.flashcard-audio {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 1;
}
</style>
