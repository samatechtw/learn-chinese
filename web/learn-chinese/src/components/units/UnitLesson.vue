<template>
  <div
    class="unit-lesson-wrap lesson-scope accent-scope"
    :style="{ '--accent': unit.color }"
  >
    <div class="unit-lesson container f-col">
      <LessonHeader
        :nav="
          getLanguageBreadcrumbs('chinese', { name: 'UnitLesson', label: unit.title })
        "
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
import { getLanguageBreadcrumbs } from '@frontend/util/misc'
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

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.unit-lesson-wrap {
  @mixin accent-page;
}

.unit-lesson {
  /* Keep horizontal padding from .container so content doesn't touch screen edges */
  padding-top: calc($header-height + 12px);
  padding-bottom: 120px;
  align-items: stretch;
}

.card-shell {
  width: 100%;
  display: flex;
  justify-content: center;
  margin-top: 24px;
}

@media (max-width: 720px) {
  .unit-lesson {
    padding-top: calc($header-height + 8px);
    padding-bottom: 100px;
  }
}
</style>
