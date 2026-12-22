import type { KeyType } from '@frontend/types'
import { shuffleArray } from '@frontend/util/misc'
import type { IZhuyinQuizState, QuizMode } from '@learn-chinese/types'
import { zhuyinSymbols } from './zhuyin-symbols'

export const quizKeys = (Object.keys(zhuyinSymbols) as KeyType[]).filter(
  (key) => !['3', '4', '6', '7'].includes(key),
)

// Keep consonants together and draw the other choices from finals and medials.
function choicesFor(mode: QuizMode, answer: KeyType) {
  if (mode === 'zhuyin') return []
  const isInitial = (key: KeyType) => /[ㄅ-ㄙ]/.test(zhuyinSymbols[key]!.s)
  const others = quizKeys.filter(
    (key) => key !== answer && isInitial(key) === isInitial(answer),
  )
  return shuffleArray([answer, ...shuffleArray(others).slice(0, 3)])
}

export function startRound(
  mode: QuizMode,
  count: number,
  missed?: KeyType[],
): IZhuyinQuizState {
  const keys = missed ? shuffleArray(missed) : shuffleArray(quizKeys).slice(0, count)
  const now = Date.now()
  return {
    keys,
    index: 0,
    choices: choicesFor(mode, keys[0]),
    guess: null,
    missed: [],
    score: 0,
    started: now,
    questionStart: now,
    elapsed: 0,
    reviewing: !!missed,
    assisted: false,
  }
}

export function answerQuestion(round: IZhuyinQuizState, mode: QuizMode, key?: KeyType) {
  const answer = round.keys[round.index]
  if (!answer) return

  // A miss only advances when the learner enters the correct answer.
  if (round.guess) {
    if (round.guess === answer || key === answer) advance(round, mode)
    return
  }

  if (!key || !(mode === 'pinyin' ? round.choices : quizKeys).includes(key)) return
  round.guess = key
  round.elapsed = Date.now() - round.questionStart
  if (key !== answer) {
    round.missed.push(answer)
  } else if (!round.reviewing) {
    round.score += 10 - Math.min(5, Math.floor(round.elapsed / 1000))
  }
}

function advance(round: IZhuyinQuizState, mode: QuizMode) {
  round.index++
  round.guess = null
  round.questionStart = Date.now()
  round.choices =
    round.index < round.keys.length ? choicesFor(mode, round.keys[round.index]) : []
}
