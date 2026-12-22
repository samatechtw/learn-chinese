<template>
  <div class="lesson-scope accent-scope" :style="{ '--accent': unit.color }">
    <div class="lesson-content container f-col">
      <LessonHeader
        back="ChineseHome"
        title="Chinese"
        :icon="unit.icon"
        :badge="unit.titleChinese"
        :progress="progress"
      />
      <div class="card-shell">
        <LessonStage :runner="runner" :phrase-info="currentPhraseInfo">
          <template #init>
            <UnitInit :unit="unit" @startLesson="startLesson" />
          </template>
          <template #complete>
            <UnitComplete
              :score="runner.score"
              :score-label="runner.scoreLabel"
              :total-questions="runner.totalQuestions"
              @restartLesson="runner.reset"
            />
          </template>
        </LessonStage>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed, watch } from 'vue'
import { IUnit, IUnitPhrase, IUnitQuestion, UnitQuestionType } from '@learn-chinese/types'
import { buildUnitQuestions } from '@learn-chinese/util/units'
import LessonHeader from './LessonHeader.vue'
import LessonStage from './LessonStage.vue'
import UnitComplete from './UnitComplete.vue'
import UnitInit from './UnitInit.vue'
import { useLessonRunner } from './use-lesson-runner'

const props = defineProps<{
  unit: IUnit
}>()

const runner = useLessonRunner<IUnitQuestion>()

const currentPhraseInfo = computed<IUnitPhrase | null>(() => {
  const phraseId = runner.currentQuestion?.phraseId
  return props.unit.phrases.find((p) => p.id === phraseId) ?? null
})

const progress = computed(() =>
  runner.phase === 'init' || runner.phase === 'complete'
    ? null
    : {
        pct: runner.progressPct,
        text: `${runner.currentIndex + 1} / ${runner.questions.length}`,
      },
)

const startLesson = (types: UnitQuestionType[]) => {
  runner.start(buildUnitQuestions(props.unit, types))
}

watch(() => props.unit.id, runner.reset)
</script>
