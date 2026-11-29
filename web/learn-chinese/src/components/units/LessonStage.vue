<template>
  <Transition name="lesson-fade" mode="out-in">
    <slot v-if="runner.phase === 'init'" name="init" />
    <slot v-else-if="runner.phase === 'complete'" name="complete" />
    <UnitResultCorrect
      v-else-if="runner.phase === 'correct'"
      :key="`correct-${runner.currentIndex}`"
      :auto-play="autoPlayResults"
      :phrase-info="phraseInfo"
      @goNext="runner.goNext"
    />
    <UnitResultIncorrect
      v-else-if="runner.phase === 'incorrect'"
      :key="`incorrect-${runner.currentIndex}`"
      :auto-play="autoPlayResults"
      :correct-answer="question?.correctAnswer ?? ''"
      :phrase-info="phraseInfo"
      :question="question"
      :wrong-answer="runner.wrongAnswer"
      @goNext="runner.goNext"
    />
    <UnitQuestionTranslatePhrase
      v-else-if="
        question?.type === 'TranslatePhrase' || question?.type === 'PinyinSelect'
      "
      :key="question.id"
      :question="question"
      :question-type-label="runner.questionTypeLabel"
      @submitAnswer="runner.submitAnswer"
    />
    <UnitQuestionFillBlank
      v-else-if="question?.type === 'FillInBlank'"
      :key="question.id"
      :question="question"
      :question-type-label="runner.questionTypeLabel"
      @submitAnswer="runner.submitAnswer"
    />
    <UnitQuestionOrderCharacters
      v-else-if="question?.type === 'OrderCharacters'"
      :key="question.id"
      :question="question"
      :question-type-label="runner.questionTypeLabel"
      :remaining-words="runner.remainingWords"
      :selected-words="runner.selectedWords"
      @deselectWord="runner.deselectWord"
      @selectWord="runner.selectWord"
      @submitOrderAnswer="runner.submitOrderAnswer"
    />
    <UnitQuestionListenSelect
      v-else-if="question?.type === 'ListenSelect'"
      :key="question.id"
      :question="question"
      :question-type-label="runner.questionTypeLabel"
      @skipQuestion="runner.skipQuestion"
      @submitAnswer="runner.submitAnswer"
    />
    <slot v-else-if="custom" name="question" :question="custom" />
  </Transition>
</template>

<script lang="ts" setup generic="Q extends LessonQuestion">
import { computed } from 'vue'
import { IUnitPhrase, IUnitQuestion } from '@learn-chinese/types'
import { LessonQuestion, LessonRunner } from './use-lesson-runner'
import UnitQuestionFillBlank from './UnitQuestionFillBlank.vue'
import UnitQuestionListenSelect from './UnitQuestionListenSelect.vue'
import UnitQuestionOrderCharacters from './UnitQuestionOrderCharacters.vue'
import UnitQuestionTranslatePhrase from './UnitQuestionTranslatePhrase.vue'
import UnitResultCorrect from './UnitResultCorrect.vue'
import UnitResultIncorrect from './UnitResultIncorrect.vue'

// Renders the card for the runner's current phase: the question, its result, or
// the shell's own `init` / `complete` cards. Question types the unit components
// don't handle go to the `question` slot.
const props = defineProps<{
  runner: LessonRunner<Q>
  phraseInfo: IUnitPhrase | null
  autoPlayResults?: boolean
}>()

defineSlots<{
  init(): unknown
  complete(): unknown
  question(props: { question: Q }): unknown
}>()

// The unit components take IUnitQuestion; anything else goes to the slot as is
const question = computed(() => props.runner.currentQuestion as IUnitQuestion | null)
const custom = computed(() => props.runner.currentQuestion as Q | null)
</script>
