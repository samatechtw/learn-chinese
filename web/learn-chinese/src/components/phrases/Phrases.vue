<template>
  <div class="phrases-wrap">
    <div class="phrases container f-col">
      <div class="header">
        <div class="title-block">
          <h1 class="hero-title">{{ ts('phrases.title') }}</h1>
          <p class="subtitle">{{ ts('phrases.subtitle') }}</p>
        </div>
        <div class="actions">
          <div class="action-row">
            <button
              type="button"
              class="action-btn"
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
                class="action-btn"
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

      <nav class="topics" :aria-label="ts('phrases.title')">
        <router-link
          class="action-btn"
          :aria-current-value="unit ? 'false' : 'page'"
          :class="{ active: !unit }"
          :to="{ name: 'ChinesePhrases' }"
        >
          {{ ts('phrases.everyday') }}
        </router-link>
        <router-link
          v-for="topic in allUnits"
          :key="topic.id"
          class="action-btn"
          :aria-current-value="unit === topic ? 'page' : 'false'"
          :class="{ active: unit === topic }"
          :to="{ name: 'ChinesePhrases', query: { unit: topic.id } }"
        >
          {{ topic.title }}
        </router-link>
        <router-link
          v-if="unit"
          class="practice"
          :to="{ name: 'UnitLesson', params: { unitId: unit.id } }"
        >
          {{ ts('phrases.practice') }} →
        </router-link>
      </nav>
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
import { computed, provide, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ts } from '@frontend/i18n'
import { shuffleArray } from '@frontend/util/misc'
import { allUnits, everydaySections } from '@learn-chinese/util/phrases'
import MoeDictionaryModal from '../vocab/MoeDictionaryModal.vue'
import PhraseSection from './PhraseSection.vue'
import { provideDictionary } from '../widgets/dictionary'
import { FlashcardKey, FlashcardState } from './flashcard-key'

const collapsed = reactive<Record<string, boolean>>({})

const route = useRoute()
const unit = computed(() => allUnits.find((topic) => topic.id === route.query.unit))
const orderedSections = ref(everydaySections)

watch(
  unit,
  (topic) => {
    if (!topic) {
      orderedSections.value = everydaySections
      return
    }
    collapsed[topic.id] = false
    orderedSections.value = [{ ...topic, title: topic.titleChinese }]
  },
  { immediate: true },
)

const flashcard = reactive<FlashcardState>({
  enabled: false,
  flipAllToken: 0,
  flipAllTo: false,
  showPinyin: true,
})

const dictRef = provideDictionary()

const toggle = (id: string) => {
  collapsed[id] = !collapsed[id]
}

const setAll = (value: boolean) => {
  for (const section of orderedSections.value) {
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

provide(FlashcardKey, flashcard)
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.phrases-wrap {
  background: $page-background;
  color: $text1;
  min-height: calc(100vh - $header-height);
}
.phrases {
  /* Keep horizontal padding from .container so content doesn't touch screen edges */
  padding-top: calc($header-height + 16px);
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
  @mixin pill-button;
}
.topics {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 24px;
}
.practice {
  @mixin title-regular 15px;
  color: var(--accent-deep);
  margin-left: auto;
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
    padding-top: calc($header-height + 12px);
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
