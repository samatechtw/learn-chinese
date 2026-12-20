<template>
  <div
    class="menu-module-wrap accent-scope"
    :class="{ 'panel-open': !!activeTerm }"
    :style="{ '--accent': menu.color }"
  >
    <div class="menu-module container f-col">
      <PageNav
        :nav="
          getLanguageBreadcrumbs('chinese', { name: 'MenuModule', label: menu.title })
        "
      />
      <header class="module-hero">
        <button
          v-if="menu.photo"
          type="button"
          class="photo-thumb"
          aria-label="Enlarge the photo of the order sheet"
          @click="photoOpen = true"
        >
          <img :src="menu.photo" alt="The paper order sheet" />
          <span class="zoom" aria-hidden="true">⤢</span>
        </button>
        <div class="hero-text">
          <div class="real-tag">Real menu</div>
          <h1 class="module-title" lang="zh-Hant">{{ menu.titleChinese }}</h1>
          <div class="module-subtitle">{{ menu.title }}</div>
          <p class="module-desc">{{ menu.description }}</p>
          <div class="module-progress">
            <div class="progress-bar">
              <div class="progress-fill" :style="{ width: `${overallPct}%` }" />
            </div>
            <span class="progress-text">
              {{ doneCount }} / {{ menu.lessons.length }} lessons done
            </span>
          </div>
        </div>
      </header>

      <div class="module-grid">
        <section class="lessons">
          <h2 class="section-heading">Lessons</h2>
          <router-link
            v-for="(lesson, i) in menu.lessons"
            :key="lesson.id"
            class="lesson-card"
            :class="{ done: statuses[i].done, capstone: lesson.capstone }"
            :to="{ name: 'MenuLesson', params: { menuId: menu.id, lessonId: lesson.id } }"
          >
            <div class="lesson-num">{{ statuses[i].done ? '✓' : i + 1 }}</div>
            <div class="lesson-body">
              <div class="lesson-title">
                {{ lesson.title }}
                <span class="lesson-zh" lang="zh-Hant">{{ lesson.titleChinese }}</span>
              </div>
              <div class="lesson-meta">
                {{ lessonSize(lesson) }} · {{ statusText(lesson, statuses[i]) }}
              </div>
              <div v-if="!lesson.capstone" class="lesson-bar">
                <div
                  class="lesson-fill"
                  :style="{
                    width: `${(statuses[i].mastered / statuses[i].total) * 100}%`,
                  }"
                />
              </div>
            </div>
            <div class="lesson-arrow" aria-hidden="true">→</div>
          </router-link>
          <button
            v-if="doneCount || anyStarted"
            type="button"
            class="reset-btn"
            @click="resetProgress"
          >
            Reset progress
          </button>
        </section>

        <section class="explore">
          <div class="explore-head">
            <h2 class="section-heading">Explore the menu</h2>
            <div class="explore-toggles">
              <MenuReadingToggle />
              <button
                type="button"
                class="toggle"
                :aria-pressed="showPinyin"
                @click="showPinyin = !showPinyin"
              >
                {{ store.menu.reading.value === 'zhuyin' ? 'Show 注音' : 'Show pinyin' }}
              </button>
              <button
                type="button"
                class="toggle"
                :aria-pressed="showEnglish"
                @click="showEnglish = !showEnglish"
              >
                Show English
              </button>
            </div>
          </div>
          <p class="explore-hint">
            Tap anything on the sheet to hear it and see what it means.
          </p>
          <MenuSheet
            :menu="menu"
            mode="explore"
            :show-pinyin="showPinyin"
            :show-english="showEnglish"
            :active-key="activeKey"
            @explore="openTerm"
          />
        </section>
      </div>
    </div>

    <MenuTermPanel :menu="menu" :term="activeTerm" @close="closeTerm" />
    <Modal :show="photoOpen" cls="menu-photo-modal" @cancel="photoOpen = false">
      <img :src="menu.photo" class="photo-full" alt="The paper order sheet" />
    </Modal>
    <MoeDictionaryModal ref="dictRef" hide-trigger />
  </div>
</template>

<script lang="ts" setup>
import { computed, provide, ref, watch } from 'vue'
import { Modal, PageNav } from '@frontend/components/widgets'
import { getLanguageBreadcrumbs } from '@frontend/util/misc'
import { store } from '@learn-chinese/store'
import { IMenu, IMenuLesson, IMenuTerm } from '@learn-chinese/types'
import { IMenuLessonStatus, lessonStatus } from '@learn-chinese/util/menus'
import { DictionaryKey } from '../phrases/dictionary-key'
import MoeDictionaryModal from '../vocab/MoeDictionaryModal.vue'
import MenuReadingToggle from './MenuReadingToggle.vue'
import MenuSheet from './MenuSheet.vue'
import MenuTermPanel from './MenuTermPanel.vue'

const props = defineProps<{
  menu: IMenu
}>()

const showPinyin = ref(false)
const showEnglish = ref(false)
const photoOpen = ref(false)
const activeTerm = ref<IMenuTerm | null>(null)
const activeKey = ref<string | null>(null)
const dictRef = ref<InstanceType<typeof MoeDictionaryModal> | null>(null)

const progress = computed(() => store.menu.progress.value[props.menu.id] ?? {})
const capstonePassed = computed(() => !!store.menu.capstonePassed.value[props.menu.id])
const capstoneBest = computed(() => store.menu.capstoneBest.value[props.menu.id])

const statuses = computed(() =>
  props.menu.lessons.map((lesson) =>
    lessonStatus(props.menu, lesson, progress.value, capstonePassed.value),
  ),
)
const doneCount = computed(() => statuses.value.filter((s) => s.done).length)
const anyStarted = computed(() => statuses.value.some((s) => s.started))
const overallPct = computed(() => (doneCount.value / props.menu.lessons.length) * 100)

const lessonSize = (lesson: IMenuLesson) =>
  lesson.capstone ? '5 orders + 5 menu hunts' : `${lesson.terms.length} terms`

const statusText = (lesson: IMenuLesson, status: IMenuLessonStatus) => {
  if (lesson.capstone) {
    if (status.done) return 'Passed'
    return capstoneBest.value !== undefined
      ? `Best ${Math.round(capstoneBest.value * 100)}%`
      : 'Pass with 80%'
  }
  if (status.done) return 'Mastered'
  if (!status.started) return 'New'
  return `${Math.round((status.mastered / status.total) * 100)}% mastered`
}

const openTerm = (term: IMenuTerm, key: string) => {
  activeTerm.value = term
  activeKey.value = key
}

const closeTerm = () => {
  activeTerm.value = null
  activeKey.value = null
}

const resetProgress = () => {
  if (window.confirm(`Reset your progress on ${props.menu.titleChinese}?`)) {
    store.menu.resetMenu(props.menu.id)
  }
}

watch(() => props.menu.id, closeTerm)

provide(DictionaryKey, (word: string) => dictRef.value?.open(word))
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.menu-module-wrap {
  @mixin accent-page;
  &.panel-open {
    padding-bottom: 45vh;
  }
}
.menu-module {
  padding-top: calc($header-height + 12px);
  padding-bottom: 120px;
}
.module-hero {
  display: flex;
  align-items: center;
  gap: 28px;
  margin-top: 20px;
}
.photo-thumb {
  position: relative;
  flex-shrink: 0;
  width: 132px;
  height: 180px;
  padding: 0;
  border: none;
  border-radius: 12px;
  overflow: hidden;
  cursor: zoom-in;
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.18);
  transform: rotate(-2deg);
  transition: transform 0.2s ease;
  &:hover {
    transform: rotate(0deg) scale(1.03);
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: top;
  }
}
.zoom {
  position: absolute;
  right: 6px;
  bottom: 6px;
  width: 26px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  background: rgba(0, 0, 0, 0.55);
  border-radius: 50%;
  font-size: 15px;
}
.hero-text {
  flex: 1;
  min-width: 0;
}
.real-tag {
  @mixin title-regular 12px;
  display: inline-block;
  color: var(--accent-deep);
  background: var(--accent-soft);
  border: 1px solid var(--accent-line);
  border-radius: 999px;
  padding: 3px 10px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.module-title {
  @mixin title 40px;
  color: var(--accent-ink);
  margin: 8px 0 2px;
}
.module-subtitle {
  @mixin title 18px;
  color: $text2;
}
.module-desc {
  @mixin text 16px;
  color: $text2;
  margin: 8px 0 0;
  max-width: 560px;
}
.module-progress {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
  max-width: 420px;
}
.progress-bar,
.lesson-bar {
  flex: 1;
  height: 8px;
  background: rgba(0, 0, 0, 0.08);
  border-radius: 999px;
  overflow: hidden;
}
.progress-fill,
.lesson-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--accent-light), var(--accent));
  border-radius: 999px;
  transition: width 0.35s ease;
}
.progress-text {
  @mixin title-regular 13px;
  color: $text2;
  white-space: nowrap;
}
.module-grid {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
  gap: 40px;
  align-items: start;
  margin-top: 40px;
}
.section-heading {
  @mixin title 22px;
  color: $color2;
  margin: 0;
  min-height: 34px;
  display: flex;
  align-items: center;
}
.lessons {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.lesson-card {
  @mixin surface-card;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  color: $text1;
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease;
  &:hover {
    transform: translateY(-2px);
    border-color: var(--accent-light);
    box-shadow: 0 12px 26px var(--accent-soft);
  }
  &.capstone {
    border-style: dashed;
  }
}
.lesson-num {
  @mixin title 16px;
  flex-shrink: 0;
  width: 34px;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent-deep);
  background: var(--accent-soft);
  border-radius: 50%;
  .done & {
    color: white;
    background: $correct;
  }
}
.lesson-body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.lesson-title {
  @mixin title 16px;
}
.lesson-zh {
  @mixin title 15px;
  color: var(--accent);
  margin-left: 4px;
}
.lesson-meta {
  @mixin text 13px;
  color: $text2;
}
.lesson-bar {
  flex: none;
  height: 5px;
  margin-top: 2px;
}
.lesson-arrow {
  @mixin title 18px;
  color: var(--accent);
  transition: transform 0.18s ease;
  .lesson-card:hover & {
    transform: translateX(3px);
  }
}
.reset-btn {
  @mixin text 13px;
  align-self: flex-start;
  color: $text3;
  background: none;
  border: none;
  padding: 4px 0;
  cursor: pointer;
  text-decoration: underline;
  &:hover {
    color: $incorrect;
  }
}
.explore-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}
.explore-toggles {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.toggle {
  @mixin pill-button;
}
.explore-hint {
  @mixin text 14px;
  color: $text2;
  margin: 6px 0 14px;
}
.photo-full {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 8px;
}

@media (max-width: 900px) {
  .module-grid {
    grid-template-columns: 1fr;
    gap: 36px;
  }
}
@media (max-width: 540px) {
  .menu-module {
    padding-top: calc($header-height + 8px);
    padding-bottom: 100px;
  }
  .module-hero {
    gap: 18px;
    align-items: flex-start;
  }
  .photo-thumb {
    width: 92px;
    height: 128px;
  }
  .module-title {
    font-size: 30px;
  }
  .module-desc {
    font-size: 15px;
  }
  /* The sheet gets the full width, like the paper original */
  .explore :deep(.menu-sheet) {
    width: calc(100% + 32px);
    max-width: none;
    margin: 0 -16px;
  }
}
</style>

<style lang="postcss">
.menu-photo-modal .modal-inner {
  width: min(600px, calc(100vw - 24px));
  max-height: calc(100vh - 32px);
  overflow-y: auto;
  padding: 44px 12px 12px;
  border-radius: 12px;
}
</style>
