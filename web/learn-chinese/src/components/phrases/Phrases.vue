<template>
  <div class="phrases-wrap">
    <div class="phrases container f-col">
      <div class="header">
        <div class="title-block">
          <PageNav
            :nav="
              getLanguageBreadcrumbs('chinese', {
                name: 'ChinesePhrases',
                label: ts('phrases.title'),
              })
            "
          />
          <h1 class="hero-title">{{ ts('phrases.title') }}</h1>
          <p class="subtitle">{{ ts('phrases.subtitle') }}</p>
        </div>
        <div class="actions">
          <div class="action-row">
            <button
              type="button"
              class="action-btn flashcard-toggle"
              :class="{ active: flashcard.enabled }"
              :aria-pressed="flashcard.enabled"
              @click="toggleFlashcard"
            >
              {{ ts('phrases.flashcards') }}
            </button>
            <template v-if="flashcard.enabled">
              <button type="button" class="action-btn" @click="flipAll(false)">
                {{ ts('phrases.show_chinese') }}
              </button>
              <button type="button" class="action-btn" @click="flipAll(true)">
                {{ ts('phrases.show_english') }}
              </button>
              <button
                type="button"
                class="action-btn pinyin-toggle"
                :class="{ active: flashcard.showPinyin }"
                :aria-pressed="flashcard.showPinyin"
                @click="togglePinyin"
              >
                {{ ts('phrases.pinyin') }}
              </button>
            </template>
          </div>
          <div class="action-row">
            <button type="button" class="action-btn" @click="randomize">
              {{ ts('phrases.randomize') }}
            </button>
            <button type="button" class="action-btn" @click="setAll(false)">
              {{ ts('phrases.expand_all') }}
            </button>
            <button type="button" class="action-btn" @click="setAll(true)">
              {{ ts('phrases.collapse_all') }}
            </button>
          </div>
        </div>
      </div>

      <div class="hint">{{ ts('phrases.hint') }}</div>

      <div class="sections">
        <PhraseSection
          v-for="section in orderedSections"
          :key="section.id"
          :section="section"
          :collapsed="!!collapsed[section.id]"
          @toggle="toggle(section.id)"
        />
      </div>
    </div>

    <MoeDictionaryModal ref="dictRef" hide-trigger />
  </div>
</template>

<script lang="ts" setup>
import { provide, reactive, ref } from 'vue'
import { PageNav } from '@frontend/components/widgets'
import { ts } from '@frontend/i18n'
import { getLanguageBreadcrumbs, shuffleArray } from '@frontend/util/misc'
import { phraseSections } from '@learn-chinese/util/phrases'
import MoeDictionaryModal from '../vocab/MoeDictionaryModal.vue'
import PhraseSection from './PhraseSection.vue'
import { DictionaryKey } from './dictionary-key'
import { FlashcardKey, FlashcardState } from './flashcard-key'

const collapsed = reactive<Record<string, boolean>>({})

// Local, shuffleable copy of the section order.
const orderedSections = ref(
  phraseSections.map((section) => ({ ...section, phrases: [...section.phrases] })),
)

const flashcard = reactive<FlashcardState>({
  enabled: false,
  flipAllToken: 0,
  flipAllTo: false,
  showPinyin: true,
})

const dictRef = ref<InstanceType<typeof MoeDictionaryModal> | null>(null)

const toggle = (id: string) => {
  collapsed[id] = !collapsed[id]
}

const setAll = (value: boolean) => {
  for (const section of phraseSections) {
    collapsed[section.id] = value
  }
}

const toggleFlashcard = () => {
  flashcard.enabled = !flashcard.enabled
}

const togglePinyin = () => {
  flashcard.showPinyin = !flashcard.showPinyin
}

// Shuffle each section's phrases independently (order is reset on page refresh).
const randomize = () => {
  orderedSections.value = orderedSections.value.map((section) => ({
    ...section,
    phrases: shuffleArray(section.phrases),
  }))
}

// Snap every card to one side: false = Chinese (front), true = English (back).
const flipAll = (toEnglish: boolean) => {
  flashcard.flipAllTo = toEnglish
  flashcard.flipAllToken++
}

provide(DictionaryKey, (word: string) => dictRef.value?.open(word))
provide(FlashcardKey, flashcard)
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.phrases-wrap {
  background: linear-gradient(130deg, #bbe1fa 0%, #e6f1ff 45%, #f7fbff 100%);
  color: $text1;
  min-height: calc(100vh - $header-height);
}
.phrases {
  /* Keep horizontal padding from .container so content doesn't touch screen edges */
  padding-top: 96px;
  padding-bottom: 140px;
}
.header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
}
.title-block {
  flex: 1;
  min-width: 260px;
}
.hero-title {
  @mixin title 36px;
  margin: 12px 0 6px 0;
  color: $color2;
}
.subtitle {
  @mixin text 16px;
  color: $text2;
  max-width: 560px;
}
.actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;
}
.action-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 10px;
}
.action-btn {
  @mixin title-regular 13px;
  color: $color2;
  background: rgba(255, 255, 255, 0.7);
  border: 1px solid rgba(50, 130, 184, 0.22);
  border-radius: 999px;
  padding: 8px 14px;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    box-shadow 0.15s ease;
}
.action-btn:hover {
  background: #ffffff;
  box-shadow: 0 6px 14px rgba(50, 130, 184, 0.16);
}
.flashcard-toggle.active,
.pinyin-toggle.active {
  color: #ffffff;
  background: $color3;
  border-color: $color3;
}
.flashcard-toggle.active:hover,
.pinyin-toggle.active:hover {
  background: $color2;
}
.hint {
  @mixin text 14px;
  color: $text2;
  margin-top: 18px;
}
.sections {
  display: flex;
  flex-direction: column;
  gap: 36px;
  margin-top: 24px;
}
@media (max-width: 720px) {
  .phrases {
    padding-top: 88px;
    padding-bottom: 120px;
  }
  .hero-title {
    font-size: 30px;
  }
  .subtitle {
    font-size: 15px;
  }
  .header {
    flex-direction: column;
    align-items: stretch;
  }
  .title-block {
    min-width: 0;
  }
  .actions {
    width: 100%;
    align-items: stretch;
  }
  .action-row {
    justify-content: flex-start;
  }
}
</style>
