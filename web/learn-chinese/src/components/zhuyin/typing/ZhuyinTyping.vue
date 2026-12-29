<template>
  <div class="zhuyin-typing quiz-scope f-col">
    <div class="progress-wrap">
      <div>{{ ts('progress') }}</div>
      <div class="progress">
        {{ `${index} / ${characters.length}` }}
      </div>
    </div>
    <div
      class="card-wrap"
      :class="{ active: questionState === 'active' }"
      :style="{ height: cardHeight }"
      @click="checkInactive()"
    >
      <div ref="content" class="card">
        <div v-if="questionState === 'init'">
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
        <div v-else-if="questionState === 'complete'">
          <div class="card-title">{{ ts('quiz_complete') }}</div>
          <button class="restart" @click.stop="restartQuiz">{{ ts('restart') }}</button>
        </div>
        <template v-else>
          <div class="prompt f-center">
            <DictionaryText class="question" :text="word.word" />
            <AudioButton
              :key="word.word"
              :text="typingAudio(word)"
              :title="`Play ${word.word}`"
            />
          </div>
          <ZhuyinTypingActive
            v-if="questionState === 'active'"
            :entry="entry"
            :pinyin="pinyin"
            :hint="hint"
            @showHint="showHint"
          />
          <ZhuyinTypingCorrect v-else :word="word" :pinyin="pinyin" />
        </template>
      </div>
    </div>
    <MoeDictionaryModal ref="dictRef" hide-trigger />
    <ZhuyinTypingOptions />
    <ZhuyinKeyboard
      v-show="!store.typing.typingOptions.value.hideKeyboard"
      class="quiz-keyboard"
      :showPinyin="store.typing.typingOptions.value.showPinyin"
      @press="keyPress"
    />
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import { shuffleArray } from '@frontend/util/misc'
import { typingAudio, type Word } from '@learn-chinese/util/word-lists'
import { ITypingEntry, Keys, KeyType } from '@frontend/types'
import { ts } from '@frontend/i18n'
import MoeDictionaryModal from '../../vocab/MoeDictionaryModal.vue'
import { store } from '@learn-chinese/store'
import {
  AudioButton,
  DictionaryText,
  provideDictionary,
  ZhuyinKeyboard,
} from '@learn-chinese/components/widgets'
import { zhuyinSymbols, zhuyinToPinyin } from '@learn-chinese/util/zhuyin'
import { IZhuyinTypingState } from '@learn-chinese/types'
import ZhuyinTypingOptions from './ZhuyinTypingOptions.vue'
import ZhuyinTypingActive from './ZhuyinTypingActive.vue'
import ZhuyinTypingCorrect from './ZhuyinTypingCorrect.vue'

const entry = ref<ITypingEntry[]>([])
const hint = ref<string>()
const dictRef = provideDictionary()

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

const word = computed(() => characterData.value.get(currentChar.value)!)
const answer = computed(() => word.value.reading.replaceAll(' ', '').replaceAll('˙', ''))
const pinyin = computed(() => zhuyinToPinyin(word.value.reading))

const showHint = (show: boolean) => {
  hint.value = show ? nextChar().next : undefined
}

const startQuestion = () => {
  hint.value = undefined
  entry.value = []
  const now = Date.now()
  const state: Partial<IZhuyinTypingState> = {
    questionState: 'active',
    showPinyin: false,
    questionStart: now,
  }
  if (questionState.value === 'init') {
    state.start = now
  } else {
    state.index = index.value + 1
  }
  store.typing.setTyping(state)
}

const recordCorrect = () => {
  const questionTime = Date.now() - (store.typing.state.value?.questionStart ?? 0)
  store.typing.setTyping({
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
    next: answer.value.charAt(expectInd),
  }
}

const keyPress = (char: string, event?: KeyboardEvent) => {
  if (dictRef.value?.showModal) return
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
  if (char === ']') {
    showHint(!hint.value)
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

  if (answer.value.length === entry.value.length && entry.value.every((e) => e.correct)) {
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
  store.typing.setTyping({
    index: 0,
    characters: chars,
    incorrect: [],
    questionState: 'init',
    start: Date.now(),
  })
}

// Long phrases and definitions can exceed the usual card height.
const content = useTemplateRef<HTMLDivElement>('content')
const cardHeight = ref<string>()
const observer = new ResizeObserver(([size]) => {
  cardHeight.value = size.borderBoxSize[0].blockSize + 'px'
})

onMounted(() => {
  observer.observe(content.value!)
  if (!store.typing.state.value) {
    restartQuiz()
  }
})
onUnmounted(() => observer.disconnect())
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

.zhuyin-typing {
  width: 100%;
  align-items: center;
}
.progress-wrap {
  @mixin title-regular 17px;
  display: flex;
  align-items: center;
  margin-top: 12px;
}
.progress {
  font-weight: 700;
  margin-left: 6px;
}
.card-wrap {
  overflow: hidden;
  &.active {
    cursor: default;
  }
  @media (prefers-reduced-motion: no-preference) {
    transition: height 180ms ease;
  }
  max-width: 540px;
  background: white;
  box-shadow: inset 0 0 0 1px $border-light;
  overflow-wrap: anywhere;
  cursor: pointer;
}
.card {
  width: 100%;
  min-width: 0;
  height: auto;
  min-height: 252px;
  padding: 20px;
  gap: 14px;
  &:has(.question) {
    justify-content: flex-start;
    padding-top: 26px;
  }
}
.prompt {
  gap: 12px;
  max-width: 100%;
}
.question {
  @mixin title 48px;
  line-height: 1.25;
  text-wrap: balance;
  :deep(button) {
    text-decoration: underline dotted #94b4cd 2px;
    text-underline-offset: 0.14em;
  }
}
.restart {
  @mixin title 16px;
  background: $blue;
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
</style>
