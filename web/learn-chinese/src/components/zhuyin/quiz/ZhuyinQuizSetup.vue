<template>
  <section class="setup">
    <fieldset>
      <legend>{{ ts('zhuyin.choose_mode') }}</legend>
      <label v-for="option in modes" :key="option.mode" class="mode">
        <span class="sample" aria-hidden="true">{{ option.sample }}</span>
        <span>
          <strong>{{ ts(option.title) }}</strong>
          <span class="description">{{ ts(option.description) }}</span>
        </span>
        <input
          type="radio"
          name="quiz-mode"
          :checked="quiz.mode.value === option.mode"
          @change="quiz.selectMode(option.mode)"
        />
      </label>
    </fieldset>
    <div v-if="round?.pausedAt" class="controls">
      <button @click="quiz.reset()">{{ ts('restart') }}</button>
      <button class="primary" @click="quiz.resume()">
        {{ ts('resume') }} ({{ round.index + 1 }} / {{ round.keys.length }})
      </button>
    </div>
    <div v-else class="controls">
      <label>
        {{ ts('zhuyin.question_count') }}
        <select
          :value="quiz.count.value"
          @change="quiz.setCount(Number(($event.target as HTMLSelectElement).value))"
        >
          <option v-for="n in [5, 10, 15, 20, 30, quizKeys.length]" :key="n">
            {{ n }}
          </option>
        </select>
      </label>
      <button class="primary" @click="quiz.start()">{{ ts('start_quiz') }}</button>
    </div>
  </section>
</template>

<script lang="ts" setup>
import { ts } from '@frontend/i18n'
import { store } from '@learn-chinese/store'
import { quizKeys } from '@learn-chinese/util/zhuyin/quiz'

const quiz = store.zhuyin
const { round } = quiz
const modes = [
  {
    mode: 'zhuyin',
    sample: 'sh',
    title: 'zhuyin.to_zhuyin',
    description: 'zhuyin.type_description',
  },
  {
    mode: 'pinyin',
    sample: 'ㄕ',
    title: 'zhuyin.to_pinyin',
    description: 'zhuyin.read_description',
  },
] as const
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.setup {
  @mixin title-regular 16px;
  width: 100%;
  max-width: 620px;
  padding: 32px;
  border: 1px solid #dce5ef;
  border-radius: 18px;
  background: white;
}
fieldset {
  margin: 0;
  padding: 0;
  min-width: 0;
  border: none;
}
legend {
  @mixin title 22px;
  padding: 0;
  margin-bottom: 22px;
}
.sample {
  @mixin size 54px;
  @mixin title 26px;
  display: grid;
  place-items: center;
  background: #edf2f7;
  color: #315676;
  border-radius: 12px;
}
.mode {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 18px;
  border: 1px solid #cad9e7;
  border-radius: 14px;
  padding: 20px;
  cursor: pointer;
  & + & {
    margin-top: 14px;
  }
  &:hover {
    border-color: #3282b8;
  }
  &:has(:checked) {
    background: #eff7ff;
    border-color: #165d96;
    box-shadow: inset 0 0 0 1px #165d96;
    .sample {
      background: #165d96;
      color: white;
    }
  }
}
strong {
  @mixin title 18px;
}
.description {
  display: block;
  margin-top: 5px;
  font-size: 15px;
  line-height: 1.45;
  color: #48627a;
}
input {
  @mixin size 19px;
  accent-color: #165d96;
  margin: 0;
  cursor: pointer;
}
.controls,
.controls label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
}
.controls {
  margin-top: 28px;
}
button,
select {
  font: inherit;
  color: inherit;
  background: white;
  border: 1px solid #cad9e7;
  border-radius: 10px;
  padding: 11px 16px;
  cursor: pointer;
  &:hover {
    border-color: #165d96;
  }
}
.primary {
  padding: 12px 28px;
  font-weight: 600;
  background: #165d96;
  border-color: #165d96;
  color: white;
  &:hover {
    background: #104e80;
  }
}
@media (max-width: 600px) {
  .setup {
    padding: 22px 18px;
  }
  legend {
    font-size: 20px;
  }
  .mode {
    padding: 16px 12px;
    gap: 12px;
  }
  .sample {
    @mixin size 40px;
    font-size: 22px;
  }
  .controls {
    flex-direction: column;
    align-items: stretch;
    gap: 20px;
    margin-top: 22px;
  }
}
@media (max-width: 360px) {
  .sample {
    display: none;
  }
  .mode {
    grid-template-columns: 1fr auto;
  }
}
</style>
