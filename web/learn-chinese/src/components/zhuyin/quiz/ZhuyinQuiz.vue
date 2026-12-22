<template>
  <ZhuyinQuizSetup v-if="!round || round.pausedAt" />
  <section v-else class="panel" aria-live="polite">
    <template v-if="!target">
      <strong
        >{{ ts('quiz_complete') }} ·
        {{ roundTime(round.questionStart - round.started) }}s</strong
      >
      <div class="result">
        {{ correctCount }} / {{ round.keys.length }} ·
        {{ Math.round((100 * correctCount) / round.keys.length) }}%
      </div>
      <div v-if="!round.reviewing">
        {{ ts('score') }} {{ round.score }} ·
        <template v-if="round.assisted">{{ ts('zhuyin.assisted') }}</template>
        <template v-else>{{ ts('high_score') }} {{ quiz.highScore.value }}</template>
      </div>
      <div class="actions">
        <button v-if="round.missed.length" class="primary" @click="quiz.start(true)">
          {{ ts('review_missed') }} ({{ round.missed.length }})
        </button>
        <button @click="quiz.reset()">{{ ts('restart') }}</button>
        <router-link :to="{ name: 'ChineseHome' }">{{ ts('back') }}</router-link>
      </div>
    </template>
    <template v-else>
      <div class="status">
        <span>{{ round.index + 1 }} / {{ round.keys.length }}</span>
        <div class="track">
          <div
            :style="{
              width: ((round.index + Number(!!guess)) / round.keys.length) * 100 + '%',
            }"
          />
        </div>
        <span>{{
          round.reviewing ? ts('zhuyin.review') : ts('score') + ' ' + round.score
        }}</span>
        <button class="reset" @click="quiz.pause()">{{ ts('zhuyin.setup') }}</button>
      </div>
      <div class="prompt">
        {{ reverse ? target.s : target.p }}
        <template v-if="guess">
          <span class="arrow">→</span>
          <span class="right">{{ reverse ? target.p : target.s }}</span>
        </template>
      </div>
      <div class="feedback">
        <template v-if="correct">
          <span class="right">{{ ts('correct') }} · {{ roundTime(round.elapsed) }}s</span>
          <button class="primary" @click="quiz.answer()">
            {{
              ts(
                round.index + 1 === round.keys.length
                  ? 'zhuyin.results'
                  : 'zhuyin.next_question',
              )
            }}
            →
          </button>
        </template>
        <template v-else-if="guess">
          <span class="wrong">✕ {{ guess.s }} = {{ guess.p }}</span>
          <span
            >{{ ts('zhuyin.correction') }}
            <b>{{ reverse ? target.p : target.s }}</b></span
          >
        </template>
        <span v-else>{{ instruction }}</span>
      </div>
      <div v-if="reverse" class="choices">
        <button
          v-for="(key, i) in round.choices"
          :key="key"
          :disabled="!!guess && (correct || key !== answer)"
          :class="{
            match: guess && key === answer,
            miss: !correct && key === round.guess,
          }"
          @click="quiz.answer(key)"
        >
          <small>{{ i + 1 }}</small>{{ zhuyinSymbols[key]!.p }}
        </button>
      </div>
    </template>
  </section>
  <template v-if="!reverse && target && !round?.pausedAt">
    <div class="options">
      <label
        ><input
          type="checkbox"
          :checked="quiz.hideKeyboard.value"
          @change="quiz.toggleKeyboard()"
        />{{ ts('hide_keyboard') }}</label
      >
      <label v-if="!quiz.hideKeyboard.value"
        ><input
          type="checkbox"
          :checked="quiz.showPinyin.value"
          @change="quiz.togglePinyin()"
        />{{ ts('zhuyin.keyboard_pinyin') }}</label
      >
    </div>
    <ZhuyinKeyboard
      class="keyboard"
      v-if="!quiz.hideKeyboard.value"
      :showPinyin="quiz.showPinyin.value"
      :highlight="guess ? target.s : undefined"
      @press="onPress"
    />
  </template>
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted } from 'vue'
import { ts } from '@frontend/i18n'
import type { KeyType } from '@frontend/types'
import { roundTime } from '@frontend/util/misc'
import { ZhuyinKeyboard } from '@learn-chinese/components/widgets'
import { store } from '@learn-chinese/store'
import { zhuyinSymbols } from '@learn-chinese/util/zhuyin'
import { quizKeys } from '@learn-chinese/util/zhuyin/quiz'
import ZhuyinQuizSetup from './ZhuyinQuizSetup.vue'

const quiz = store.zhuyin
const { round } = quiz
const reverse = computed(() => quiz.mode.value === 'pinyin')
const instruction = computed(() =>
  ts(reverse.value ? 'zhuyin.find_sound' : 'zhuyin.find_symbol'),
)
const answer = computed(() => round.value?.keys[round.value.index])
const target = computed(() => answer.value && zhuyinSymbols[answer.value])
const guess = computed(() => round.value?.guess && zhuyinSymbols[round.value.guess])
const correct = computed(() => !!guess.value && round.value?.guess === answer.value)
const correctCount = computed(() =>
  round.value ? round.value.keys.length - round.value.missed.length : 0,
)

function onPress(key: KeyType, event?: KeyboardEvent) {
  if (!event) quiz.answer(key)
}

function onKeydown(event: KeyboardEvent) {
  if (
    !target.value ||
    round.value?.pausedAt ||
    event.repeat ||
    event.isComposing ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.defaultPrevented
  ) {
    return
  }
  const element = event.target
  const proceed = event.key === 'Enter' || event.key === ' '
  if (
    element instanceof Element &&
    (element.closest('select, textarea, [contenteditable], input:not([type=checkbox])') ||
      (proceed && element.closest('button, a, input')))
  ) {
    return
  }

  const key = event.key.toLowerCase() as KeyType
  const choice = reverse.value ? round.value?.choices[Number(key) - 1] : key
  if (!proceed && (!choice || !quizKeys.includes(choice))) return
  if (correct.value || !proceed) {
    event.preventDefault()
    quiz.answer(proceed ? undefined : choice)
  }
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onUnmounted(() => document.removeEventListener('keydown', onKeydown))
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.panel,
.options {
  @mixin title-regular 15px;
  display: flex;
  align-items: center;
  justify-content: center;
}
button {
  font: inherit;
  color: inherit;
  background: white;
  border: 1px solid #cad9e7;
  border-radius: 10px;
  padding: 9px 14px;
  cursor: pointer;
}
.panel {
  flex-direction: column;
  width: 100%;
  max-width: 580px;
  background: white;
  border: 1px solid #dce5ef;
  border-radius: 18px;
  padding: 26px 32px;
  min-height: 220px;
  gap: 18px;
  text-align: center;
}
strong {
  @mixin title 20px;
}
.primary {
  background: #165d96;
  color: white;
  font-weight: 600;
  padding: 9px 20px;
  &:hover {
    background: #104e80;
  }
}
.status,
.actions,
.feedback,
label {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}
.status {
  width: 100%;
  font-variant-numeric: tabular-nums;
}
.track {
  flex: 1;
  height: 6px;
  border-radius: 8px;
  background: #e4edf5;
  div {
    background: #3282b8;
    border-radius: inherit;
    height: 100%;
  }
}
.reset,
a {
  color: #165d96;
  border: 0;
  padding: 2px;
}
.prompt,
.result {
  @mixin title 56px;
  line-height: 1.35;
  display: flex;
  align-items: center;
  gap: 16px;
}
.arrow {
  font-size: 28px;
  color: #7a93aa;
}
.result {
  font-size: 32px;
}
.feedback {
  min-height: 40px;
  color: #46617c;
}
.right {
  color: #107149;
}
.wrong {
  white-space: nowrap;
  color: #ad3636;
}
.choices {
  display: grid;
  width: 100%;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  margin-bottom: 6px;
  button {
    @mixin title 24px;
    position: relative;
    padding: 14px 0;
    &:enabled:hover {
      background: #eff7ff;
      border-color: #165d96;
    }
    &:disabled {
      cursor: default;
    }
    &.match {
      background: #e5f7ef;
      border-color: #239464;
      color: #107149;
    }
    &.miss {
      background: #fff3f3;
      border-color: #d47878;
      color: #ad3636;
    }
  }
  small {
    position: absolute;
    top: 5px;
    left: 8px;
    font-size: 12px;
    color: #536f87;
  }
}
.actions {
  flex-wrap: wrap;
}
.options {
  gap: 18px;
  margin: 14px 0 18px;
}
label {
  gap: 6px;
  cursor: pointer;
}
input {
  @mixin size 16px;
  accent-color: #165d96;
  margin: 0;
}
@media (max-width: 520px) {
  .options,
  .status {
    font-size: 14px;
  }
  .choices {
    grid-template-columns: repeat(2, 1fr);
  }
  .panel {
    padding: 20px 16px;
  }
  .prompt {
    font-size: 48px;
    gap: 10px;
  }
  .options {
    gap: 10px;
    flex-wrap: wrap;
  }
}

@media (max-height: 740px) {
  .panel {
    min-height: 184px;
    padding-block: 18px;
    gap: 12px;
  }
  .prompt {
    font-size: 48px;
  }
  .options {
    margin: 14px 0 16px;
  }
  .keyboard :deep(.key-w) {
    height: 50px;
  }
}
@media (max-width: 760px) {
  .keyboard {
    width: calc(100% + 32px);
    max-width: 98vw;
  }
  .keyboard :deep(.k-) {
    position: relative;
    inset: auto;
  }
  .keyboard :deep(.p) {
    font-size: 12px;
  }
  .keyboard :deep(.key-w) {
    margin-right: 4px;
    min-width: 0;
  }
}
</style>
