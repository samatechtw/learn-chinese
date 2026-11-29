import { computed, reactive, ref, Ref } from 'vue'
import { IUnitQuestion, UnitQuestionType } from '@learn-chinese/types'

export type LessonPhase = 'init' | 'active' | 'correct' | 'incorrect' | 'complete'

// Any question the runner can step through. Units use IUnitQuestion as is; menu
// lessons add their own types, rendered through LessonStage's `question` slot.
export type LessonQuestion = Omit<IUnitQuestion, 'type'> & { type: string }

export interface LessonRunnerOptions<Q extends LessonQuestion> {
  // Re-queue a missed question this many questions later, until it's answered
  // correctly. Off when unset.
  requeueMissed?: number
  // Builds the re-queued copy, e.g. with fresh options. Defaults to the same question.
  requeue?: (question: Q) => Q
  // Called for every answer, including retries (question.retry is set on those)
  onAnswer?: (question: Q, correct: boolean) => void
}

const typeLabels: Record<UnitQuestionType, string> = {
  TranslatePhrase: 'Select the meaning',
  FillInBlank: 'Fill in the blank',
  OrderCharacters: 'Put the words in order',
  ListenSelect: 'Listen and select',
  PinyinSelect: 'Select the pinyin',
}

// The question/answer state machine shared by UnitLesson and MenuLesson:
// init → active → correct | incorrect → active … → complete.
// The score counts questions answered correctly on the first try.
export function useLessonRunner<Q extends LessonQuestion>(
  options: LessonRunnerOptions<Q> = {},
) {
  const phase = ref<LessonPhase>('init')
  const questions = ref([]) as Ref<Q[]>
  const currentIndex = ref(0)
  const score = ref(0)
  const wrongAnswer = ref('')
  const selectedWords = ref<string[]>([])
  const remainingWords = ref<string[]>([])
  let requeueCount = 0

  const currentQuestion = computed<Q | null>(
    () => questions.value[currentIndex.value] ?? null,
  )

  // Questions that count toward the score (re-queued copies don't)
  const totalQuestions = computed(() => questions.value.filter((q) => !q.retry).length)

  const progressPct = computed(() =>
    questions.value.length > 0 ? (currentIndex.value / questions.value.length) * 100 : 0,
  )

  const questionTypeLabel = computed(() => {
    const question = currentQuestion.value
    if (!question) return ''
    return question.label ?? typeLabels[question.type as UnitQuestionType] ?? ''
  })

  const scoreLabel = computed(() => {
    const pct = totalQuestions.value > 0 ? score.value / totalQuestions.value : 0
    if (pct >= 0.9) return 'Excellent!'
    if (pct >= 0.7) return 'Good job!'
    if (pct >= 0.5) return 'Keep practicing!'
    return 'Try again!'
  })

  const syncWordBank = () => {
    selectedWords.value = []
    remainingWords.value = [...(currentQuestion.value?.wordBank ?? [])]
  }

  const reset = () => {
    questions.value = []
    currentIndex.value = 0
    score.value = 0
    wrongAnswer.value = ''
    selectedWords.value = []
    remainingWords.value = []
    phase.value = 'init'
  }

  const start = (lessonQuestions: Q[]) => {
    reset()
    questions.value = lessonQuestions
    phase.value = lessonQuestions.length > 0 ? 'active' : 'complete'
    syncWordBank()
  }

  const advance = () => {
    if (currentIndex.value >= questions.value.length - 1) {
      phase.value = 'complete'
      return
    }
    currentIndex.value += 1
    wrongAnswer.value = ''
    phase.value = 'active'
    syncWordBank()
  }

  const requeue = (question: Q) => {
    const gap = options.requeueMissed
    if (!gap) return
    requeueCount += 1
    const copy: Q = {
      ...(options.requeue?.(question) ?? question),
      id: `${question.id}~retry${requeueCount}`,
      retry: true,
    }
    const at = Math.min(currentIndex.value + 1 + gap, questions.value.length)
    questions.value.splice(at, 0, copy)
  }

  const submitAnswer = (answer: string) => {
    const question = currentQuestion.value
    if (phase.value !== 'active' || !question) return
    const correct = answer === question.correctAnswer
    if (correct) {
      if (!question.retry) {
        score.value += 1
      }
      phase.value = 'correct'
    } else {
      wrongAnswer.value = answer
      phase.value = 'incorrect'
      requeue(question)
    }
    options.onAnswer?.(question, correct)
  }

  const selectWord = (bankIndex: number) => {
    const word = remainingWords.value[bankIndex]
    if (word === undefined) return
    selectedWords.value.push(word)
    remainingWords.value.splice(bankIndex, 1)
  }

  const deselectWord = (selIndex: number) => {
    const word = selectedWords.value[selIndex]
    if (word === undefined) return
    selectedWords.value.splice(selIndex, 1)
    remainingWords.value.push(word)
  }

  const submitOrderAnswer = () => {
    submitAnswer(selectedWords.value.join(''))
  }

  return reactive({
    phase,
    questions,
    currentIndex,
    currentQuestion,
    score,
    totalQuestions,
    wrongAnswer,
    selectedWords,
    remainingWords,
    progressPct,
    questionTypeLabel,
    scoreLabel,
    start,
    reset,
    goNext: advance,
    skipQuestion: advance,
    submitAnswer,
    selectWord,
    deselectWord,
    submitOrderAnswer,
  })
}

export type LessonRunner<Q extends LessonQuestion = LessonQuestion> = ReturnType<
  typeof useLessonRunner<Q>
>
