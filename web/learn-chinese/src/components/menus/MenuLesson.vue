<template>
  <div
    class="menu-lesson-wrap lesson-scope accent-scope"
    :style="{ '--accent': menu.color }"
  >
    <div class="menu-lesson container f-col">
      <LessonHeader
        :nav="nav"
        :icon="menu.icon"
        :badge="lesson.titleChinese"
        :progress="progress"
      >
        <button
          type="button"
          class="audio-toggle"
          :aria-pressed="autoPlay"
          title="Play audio automatically as cards and questions appear"
          @click="store.misc.setPlayAudio(!autoPlay)"
        >
          Auto-play {{ autoPlay ? 'on' : 'off' }}
        </button>
        <MenuReadingToggle />
      </LessonHeader>

      <div ref="cardShell" class="card-shell">
        <LessonStage :runner="runner" :phrase-info="phraseInfo" auto-play-results>
          <template #init>
            <MenuLearnCards
              v-if="learnTerms"
              key="learn"
              :menu="menu"
              :terms="learnTerms"
              :title="pendingRun ? 'New in this run' : 'Review cards'"
              done-label="Start practice"
              @seen="(id) => store.menu.markSeen(menu.id, [id])"
              @done="beginRun"
            />
            <div v-else key="intro" class="card intro-card">
              <div class="big-icon">{{ lesson.capstone ? '🧾' : menu.icon }}</div>
              <div class="lesson-number">Lesson {{ lessonIndex + 1 }}</div>
              <div class="card-title">{{ lesson.title }}</div>
              <div class="card-subtitle" lang="zh-Hant">{{ lesson.titleChinese }}</div>
              <div v-if="lesson.intro" class="card-desc">{{ lesson.intro }}</div>
              <div v-if="!lesson.capstone" class="mastery">
                <div class="mastery-bar">
                  <div class="mastery-fill" :style="{ width: `${masteryPct}%` }" />
                </div>
                <div class="mastery-text">
                  {{ status.mastered }} / {{ status.total }} skills mastered
                </div>
              </div>
              <div v-else-if="capstoneBest !== undefined" class="mastery-text">
                Best score: {{ Math.round(capstoneBest * 100) }}%
                {{ status.done ? '· Passed ✓' : '' }}
              </div>
              <div class="button-row">
                <button type="button" class="start-btn" @click="startRun">
                  {{ startLabel }}
                </button>
                <button
                  v-if="!lesson.capstone"
                  type="button"
                  class="secondary-btn"
                  @click="reviewCards"
                >
                  Review cards
                </button>
              </div>
            </div>
          </template>

          <template #complete>
            <div class="card complete-card">
              <div class="big-icon">{{ completeIcon }}</div>
              <div class="card-title">{{ completeTitle }}</div>
              <div class="score-display">
                <span class="score-num">{{ runner.score }}</span>
                <span class="score-denom">/ {{ runner.totalQuestions }}</span>
              </div>
              <div class="score-label">right on the first try</div>
              <div v-if="!lesson.capstone" class="mastery">
                <div class="mastery-bar">
                  <div class="mastery-fill" :style="{ width: `${masteryPct}%` }" />
                </div>
                <div class="mastery-text">
                  {{ status.mastered }} / {{ status.total }} skills mastered
                </div>
              </div>
              <div v-else class="card-desc">
                {{
                  capstonePassedNow
                    ? 'You can read this menu and order from it.'
                    : `You need ${Math.ceil(runner.totalQuestions * CAPSTONE_PASS)} to pass. Every run is a new set of orders.`
                }}
              </div>
              <div class="button-row">
                <router-link
                  v-if="nextLesson && (status.done || lesson.capstone)"
                  class="start-btn"
                  :to="{
                    name: 'MenuLesson',
                    params: { menuId: menu.id, lessonId: nextLesson.id },
                  }"
                >
                  Next: {{ nextLesson.title }} →
                </router-link>
                <button
                  type="button"
                  :class="nextLesson && status.done ? 'secondary-btn' : 'start-btn'"
                  @click="startRun"
                >
                  {{ againLabel }}
                </button>
                <router-link
                  class="secondary-btn"
                  :to="{ name: 'MenuModule', params: { menuId: menu.id } }"
                >
                  Back to the menu
                </router-link>
              </div>
            </div>
          </template>

          <template #question="{ question }">
            <MenuQuestionHunt
              v-if="question.type === 'MenuHunt'"
              :menu="menu"
              :question="question"
              :question-type-label="runner.questionTypeLabel"
              @submitAnswer="runner.submitAnswer"
            />
            <MenuQuestionOrder
              v-else-if="question.type === 'MenuOrder'"
              :menu="menu"
              :question="question"
              :question-type-label="runner.questionTypeLabel"
              @submitAnswer="runner.submitAnswer"
            />
          </template>
        </LessonStage>
      </div>
    </div>
    <MoeDictionaryModal ref="dictRef" hide-trigger />
  </div>
</template>

<script lang="ts" setup>
import { computed, nextTick, provide, ref, watch } from 'vue'
import { getLanguageBreadcrumbs } from '@frontend/util/misc'
import { store } from '@learn-chinese/store'
import {
  IMenu,
  IMenuLesson,
  IMenuQuestion,
  IMenuTerm,
  IUnitPhrase,
} from '@learn-chinese/types'
import {
  buildMenuRun,
  CAPSTONE_PASS,
  findTerm,
  lessonStatus,
  lessonTerms,
  rebuildQuestion,
  showReading,
  termAudio,
  unseenRunTerms,
} from '@learn-chinese/util/menus'
import { DictionaryKey } from '../phrases/dictionary-key'
import LessonHeader from '../units/LessonHeader.vue'
import LessonStage from '../units/LessonStage.vue'
import { useLessonRunner } from '../units/use-lesson-runner'
import MoeDictionaryModal from '../vocab/MoeDictionaryModal.vue'
import MenuLearnCards from './MenuLearnCards.vue'
import MenuReadingToggle from './MenuReadingToggle.vue'
import MenuQuestionHunt from './MenuQuestionHunt.vue'
import MenuQuestionOrder from './MenuQuestionOrder.vue'

// One lesson of a menu module. A run opens with learn cards for terms not seen yet,
// then steps through the questions with the shared lesson runner. Misses come back
// ~3 questions later with fresh options; first-try answers build mastery.
const props = defineProps<{
  menu: IMenu
  lesson: IMenuLesson
}>()

const dictRef = ref<InstanceType<typeof MoeDictionaryModal> | null>(null)
const cardShell = ref<HTMLElement | null>(null)
// Learn cards being shown (null: the intro card)
const learnTerms = ref<IMenuTerm[] | null>(null)
// The run to start once the learn cards are done
const pendingRun = ref<IMenuQuestion[] | null>(null)
const capstonePassedNow = ref(false)

const runner = useLessonRunner<IMenuQuestion>({
  // The capstone is a test: each order is asked once
  requeueMissed: props.lesson.capstone ? undefined : 3,
  requeue: (question) => rebuildQuestion(props.menu, question, reading.value),
  onAnswer: (question, correct) => {
    if (question.termId && question.skill) {
      store.menu.recordAnswer(
        props.menu.id,
        question.termId,
        question.skill,
        correct,
        !question.retry,
      )
    }
  },
})

const autoPlay = computed(() => store.misc.playAudio.value)
const reading = computed(() => store.menu.reading.value)
const progressMap = computed(() => store.menu.progress.value[props.menu.id] ?? {})
const seen = computed(() => store.menu.seen.value[props.menu.id] ?? {})
const capstoneBest = computed(() => store.menu.capstoneBest.value[props.menu.id])
const status = computed(() =>
  lessonStatus(
    props.menu,
    props.lesson,
    progressMap.value,
    !!store.menu.capstonePassed.value[props.menu.id],
  ),
)
const masteryPct = computed(() =>
  status.value.total ? (status.value.mastered / status.value.total) * 100 : 0,
)

const lessonIndex = computed(() => props.menu.lessons.indexOf(props.lesson))
const nextLesson = computed(() => props.menu.lessons[lessonIndex.value + 1])

const nav = computed(() => [
  ...getLanguageBreadcrumbs('chinese', {
    name: 'MenuModule',
    label: props.menu.titleChinese,
  }),
  { label: props.lesson.title },
])

const progress = computed(() =>
  runner.phase === 'init' || runner.phase === 'complete'
    ? null
    : {
        pct: runner.progressPct,
        text: `${runner.currentIndex + 1} / ${runner.questions.length}`,
      },
)

const startLabel = computed(() => {
  if (props.lesson.capstone) return status.value.done ? 'Take it again' : 'Start'
  if (status.value.done) return 'Practice again'
  return status.value.started ? 'Continue' : 'Start'
})

const againLabel = computed(() => {
  if (props.lesson.capstone) return 'Try again'
  return status.value.done ? 'Practice again' : 'Keep going'
})

const completeIcon = computed(() => {
  if (props.lesson.capstone) return capstonePassedNow.value ? '🎉' : '🧾'
  return status.value.done ? '🎉' : '👏'
})

const completeTitle = computed(() => {
  if (props.lesson.capstone) return capstonePassedNow.value ? 'Passed!' : 'Not yet'
  return status.value.done ? 'Lesson mastered!' : 'Run complete'
})

const phraseInfo = computed<IUnitPhrase | null>(() => {
  const question = runner.currentQuestion
  if (!question) return null
  const term = question.termId ? findTerm(props.menu, question.termId) : null
  const info =
    question.reveal ??
    (term && {
      id: term.id,
      chinese: term.zh,
      pinyin: term.pinyin,
      english: term.en,
      audio: termAudio(term),
    })
  return info ? { ...info, pinyin: showReading(info.pinyin, reading.value) } : null
})

const beginRun = () => {
  const questions =
    pendingRun.value ??
    buildMenuRun(props.menu, props.lesson, progressMap.value, reading.value)
  learnTerms.value = null
  pendingRun.value = null
  runner.start(questions)
}

const startRun = () => {
  const questions = buildMenuRun(
    props.menu,
    props.lesson,
    progressMap.value,
    reading.value,
  )
  const unseen = unseenRunTerms(props.menu, props.lesson, questions, seen.value)
  if (unseen.length) {
    pendingRun.value = questions
    learnTerms.value = unseen
    runner.reset()
  } else {
    learnTerms.value = null
    runner.start(questions)
  }
}

const reviewCards = () => {
  pendingRun.value = null
  learnTerms.value = lessonTerms(props.menu, props.lesson)
}

watch(
  () => runner.phase,
  (phase) => {
    if (phase === 'complete' && props.lesson.capstone) {
      const score = runner.totalQuestions ? runner.score / runner.totalQuestions : 0
      capstonePassedNow.value = score >= CAPSTONE_PASS
      store.menu.recordCapstone(props.menu.id, score, capstonePassedNow.value)
    }
  },
)

// Sheet questions scroll the page; bring each new card back into view
watch(
  () => [runner.phase, runner.currentIndex, learnTerms.value],
  async () => {
    await nextTick()
    const top = cardShell.value?.getBoundingClientRect().top ?? 0
    if (top < 0) {
      window.scrollTo({ top: window.scrollY + top - 100, behavior: 'smooth' })
    }
  },
)

provide(DictionaryKey, (word: string) => dictRef.value?.open(word))
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.menu-lesson-wrap {
  @mixin accent-page;
}
.menu-lesson {
  padding-top: calc($header-height + 12px);
  padding-bottom: 140px;
  align-items: stretch;
}
.card-shell {
  width: 100%;
  display: flex;
  justify-content: center;
  margin-top: 24px;
}
.audio-toggle {
  @mixin pill-button;
  padding: 6px 12px;
}
.lesson-number {
  @mixin title-regular 13px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--accent-deep);
  margin-bottom: -12px;
}
.mastery {
  width: 100%;
  max-width: 360px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.mastery-bar {
  height: 8px;
  background: rgba(0, 0, 0, 0.08);
  border-radius: 999px;
  overflow: hidden;
}
.mastery-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--accent-light), var(--accent));
  border-radius: 999px;
  transition: width 0.35s ease;
}
.mastery-text {
  @mixin title-regular 13px;
  color: $text2;
}
.lesson-scope .start-btn,
.lesson-scope .secondary-btn {
  display: inline-flex;
  align-items: center;
  text-decoration: none;
}
/* Sheet questions: the sheet gets most of the card's width */
.card-shell :deep(.sheet-card) {
  padding-bottom: 96px;
}

@media (max-width: 720px) {
  .menu-lesson {
    padding-top: calc($header-height + 8px);
  }
  .card-shell :deep(.sheet-card) {
    padding-left: 8px;
    padding-right: 8px;
  }
}
</style>
