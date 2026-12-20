<template>
  <div class="zhuyin-typing f-col">
    <div class="progress-wrap">
      <div>{{ ts('progress') }}</div>
      <div class="progress">
        {{ `${index} / ${characters.length}` }}
      </div>
      <div class="score-wrap" :class="{ active: !!scoreAdd }">
        <div class="score-label">
          {{ ts('score') }}
        </div>
        <div class="score">
          {{ prevScore ?? store.typing.state.value?.score ?? 0 }}
        </div>
        <div class="score-add">
          {{ `+${scoreAdd}` }}
        </div>
      </div>
    </div>
    <div class="card-wrap f-center-col" @click="checkInactive()">
      <Transition name="fade" mode="out-in">
        <div v-if="questionState === 'init'" class="card">
          <div class="card-title">
            {{ ts('start_quiz') }}
          </div>
          <div class="card-text">
            {{ ts('continue') }}
          </div>
          <label class="order" @click.stop>
            <input
              type="checkbox"
              :checked="store.typing.typingOptions.value.order === 'list'"
              @change="toggleOrder"
              @keydown.space.stop
            />
            {{ ts('lists.in_order') }}
          </label>
        </div>
        <div v-else-if="questionState === 'complete'" class="card">
          <div class="card-title">{{ ts('quiz_complete') }}</div>
          <button @click.stop="restartQuiz">{{ ts('restart') }}</button>
        </div>
        <ZhuyinTypingActive
          v-else-if="questionState === 'active'"
          :entry="entry"
          :card="card"
          :hint="hint"
          class="card"
          @showHint="showHint"
        />
        <ZhuyinTypingCorrect
          v-else-if="questionState === 'correct'"
          :entry="entry.map((e) => e.s).join('')"
          :card="card"
          class="card"
        />
      </Transition>
    </div>
    <ZhuyinTypingOptions />
    <ZhuyinKeyboard
      v-show="!store.typing.typingOptions.value.hideKeyboard"
      class="quiz-keyboard"
      :showPinyin="cheating"
      @press="keyPress"
    />
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref } from 'vue'
import { shuffleArray } from '@frontend/util/misc'
import type { Word } from '@learn-chinese/util/word-lists'
import { ITypingEntry, Keys, KeyType } from '@frontend/types'
import { ts } from '@frontend/i18n'
import { useScoreAnimate } from '@frontend/util/ui'
import { store } from '@learn-chinese/store'
import { ZhuyinKeyboard } from '@learn-chinese/components/widgets'
import { zhuyinSymbols, zhuyinToPinyin } from '@learn-chinese/util/zhuyin'
import { ITypingQuestion, IZhuyinTypingState } from '@learn-chinese/types'
import ZhuyinTypingOptions from './ZhuyinTypingOptions.vue'
import ZhuyinTypingActive from './ZhuyinTypingActive.vue'
import ZhuyinTypingCorrect from './ZhuyinTypingCorrect.vue'

const entry = ref<ITypingEntry[]>([])
const hint = ref()
const { prevScore, scoreAdd, animate } = useScoreAnimate()

const cheating = computed(() => {
  return !!store.typing.typingOptions.value.cheating
})

const questionState = computed(() => {
  return store.typing.state.value?.questionState ?? 'init'
})

const index = computed(() => {
  if (store.typing.state.value?.questionState === 'complete') {
    return characters.value.length
  }
  return store.typing.state.value?.index ?? 0
})

const props = defineProps<{ words: Word[] }>()
const characterData = computed(() => new Map(props.words.map((w) => [w.word, w])))
const characters = computed<readonly string[]>(() => {
  return store.typing.state.value?.characters ?? [...characterData.value.keys()]
})

const currentChar = computed<string>(() => {
  const ind =
    index.value >= characters.value.length ? characters.value.length - 1 : index.value
  return characters.value[ind]
})

const card = computed<ITypingQuestion>(() => {
  const info = characterData.value.get(currentChar.value)!
  return {
    question: currentChar.value,
    answer: info.reading.replaceAll(' ', '').replaceAll('˙', ''),
    audio: undefined,
    pinyin: zhuyinToPinyin(info.reading),
  }
})

const showHint = (show: boolean) => {
  if (show) {
    const { next } = nextChar()
    hint.value = next
    store.typing.incrementCheated(1)
  } else {
    hint.value = undefined
  }
}

const startQuestion = () => {
  hint.value = undefined
  entry.value = []
  const now = Date.now()
  const state: Partial<IZhuyinTypingState> = {
    questionState: 'active',
    questionStart: now,
  }
  if (questionState.value === 'init') {
    state.start = now
  } else {
    state.index = index.value + 1
  }
  store.typing.startQuestion(state)
}

const recordCorrect = () => {
  const reviewing = store.typing.state.value?.reviewing
  const prevScore = store.typing.state.value?.score ?? 0
  const cheated = store.typing.state.value?.cheated ?? 0
  const questionTime = Date.now() - (store.typing.state.value?.questionStart ?? 0)
  let score = 10 - cheated
  if (questionTime < 2000) {
    score += 5
  } else if (questionTime < 4000) {
    score += 4
  } else if (questionTime < 6000) {
    score += 3
  } else if (questionTime < 8000) {
    score += 2
  } else if (questionTime < 10000) {
    score += 1
  }
  animate(score, prevScore)
  store.typing.setTyping({
    score: reviewing ? prevScore : prevScore + score,
    questionTime,
    questionState: 'correct',
  })
}

const checkInactive = (char?: string): boolean => {
  if (char === 'Meta' || char === 'Tab') return true
  if (questionState.value === 'active') return false
  if (questionState.value === 'correct' && index.value === characters.value.length - 1) {
    store.typing.typingComplete()
  } else if (questionState.value !== 'complete') {
    startQuestion()
  }
  return true
}

const hasError = () => {
  return entry.value.some((e) => !e.correct)
}

const nextChar = (): { error: boolean; next: string } => {
  const error = hasError()
  const expectInd = error ? entry.value.length - 1 : entry.value.length
  return {
    error,
    next: card.value.answer.charAt(expectInd),
  }
}

const keyPress = (char: string, event?: KeyboardEvent) => {
  if (char === Keys.Delete) {
    if (entry.value.length) {
      entry.value.pop()
    }
    return
  }
  if (
    event?.metaKey ||
    event?.ctrlKey ||
    event?.altKey ||
    event?.isComposing ||
    (event?.target instanceof Element &&
      event.target.closest('button') &&
      ['Enter', ' '].includes(char)) ||
    checkInactive(char)
  ) {
    return
  }
  const symbol = zhuyinSymbols[char as KeyType]
  if (!symbol) {
    return
  }
  const { error, next } = nextChar()
  const correct = symbol.s === next
  const newVal = { s: symbol.s, correct }
  if (error) {
    entry.value[entry.value.length - 1] = newVal
  } else {
    entry.value.push(newVal)
  }
  hint.value = undefined
  if (!correct) {
    store.typing.recordMistake()
  }

  if (
    card.value.answer.length === entry.value.length &&
    entry.value.every((e) => e.correct)
  ) {
    recordCorrect()
  }
}

function toggleOrder(event: Event) {
  const checkbox = event.target as HTMLInputElement
  store.typing.setTypingOptions({ order: checkbox.checked ? 'list' : 'random' })
  checkbox.blur()
  restartQuiz()
}

const restartQuiz = () => {
  const order = store.typing.typingOptions.value.order
  let chars = [...characterData.value.keys()]
  if (order === 'random') {
    chars = shuffleArray(chars)
  } else if (order === 'difficult') {
    const d = store.typing.typingDifficulty.value
    chars = chars.sort((a, b) => (d[a] ?? 0) - (d[b] ?? 0))
  }
  const limit = store.typing.typingOptions.value.count || 'all'
  if (limit !== 'all') {
    chars = chars.slice(0, parseInt(limit))
  }
  store.typing.setTypingOptions({ cheating: false })
  store.typing.setTyping({
    index: 0,
    characters: chars,
    incorrect: [],
    score: 0,
    questionState: 'init',
    start: Date.now(),
    cheated: 0,
    reviewing: false,
  })
}

onMounted(() => {
  if (!store.typing.state.value) {
    restartQuiz()
  }
  // If the user refreshes the page on the correct screen, recreate the entry for display
  if (questionState.value === 'correct') {
    ;[...card.value.answer].forEach((s) => entry.value.push({ s, correct: true }))
  }
})
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.zhuyin-typing {
  width: 100%;
  align-items: center;
}
.card-wrap {
  min-height: 240px;
  max-width: 540px;
  background: white;
  border: 1px solid #dce5ef;
  overflow-wrap: anywhere;
  cursor: pointer;
}
.card {
  width: 100%;
  min-width: 0;
  padding: 24px 14px;
}
button {
  @mixin title 16px;
  background: #165d96;
  color: white;
  border: 0;
  border-radius: 10px;
  padding: 12px 20px;
  margin-top: 16px;
  cursor: pointer;
}
.order {
  @mixin title-regular 15px;
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 18px;
  cursor: pointer;
}
.score {
  font-weight: 700;
  margin-left: 6px;
}
.score-add {
  @mixin title 16px;
  position: absolute;
  right: -30px;
  top: -12px;
  color: $correct;
  opacity: 0;
}
.score-wrap {
  display: flex;
  margin-left: 16px;
  position: relative;
  transition: transform 0.2s ease;
  &.active {
    transform: scale(1.4);
    .score-add {
      opacity: 1;
    }
  }
}
</style>
