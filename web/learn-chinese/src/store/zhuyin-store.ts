import { LocalStoragePlugin, useModule } from '@samatech/vue-store'
import type { IZhuyinQuizState, QuizMode } from '@learn-chinese/types'
import { answerQuestion, quizKeys, startRound } from '@learn-chinese/util/zhuyin/quiz'
import type { KeyType } from '@frontend/types'

export interface IZhuyinState {
  mode: QuizMode
  rounds: Partial<Record<QuizMode, IZhuyinQuizState>>
  count: number
  quizHighScore: Record<string, number>
  hideKeyboard: boolean
  showPinyin: boolean
}

function scoreKey(mode: QuizMode, count: number) {
  const size = count === quizKeys.length ? 'all' : String(count)
  return mode === 'zhuyin' ? size : 'pinyin-' + size
}

const getters = (state: IZhuyinState) => ({
  round: () => state.rounds[state.mode],
  highScore: () =>
    state.quizHighScore[
      scoreKey(state.mode, state.rounds[state.mode]?.keys.length ?? state.count)
    ] ?? 0,
})

const mutations = (state: IZhuyinState) => ({
  selectMode(mode: QuizMode) {
    state.mode = mode
  },
  pause() {
    const current = state.rounds[state.mode]
    if (current) current.pausedAt = Date.now()
  },
  resume() {
    const next = state.rounds[state.mode]
    if (next?.pausedAt) {
      const pause = Date.now() - next.pausedAt
      next.started += pause
      next.questionStart += pause
      delete next.pausedAt
    }
  },
  setCount(count: number) {
    state.count = count
  },
  toggleKeyboard() {
    state.hideKeyboard = !state.hideKeyboard
  },
  togglePinyin() {
    state.showPinyin = !state.showPinyin
    const round = state.rounds.zhuyin
    if (round && state.showPinyin) round.assisted = true
  },
  reset() {
    delete state.rounds[state.mode]
    if (state.mode === 'zhuyin') state.showPinyin = false
  },
  start(review = false) {
    const missed = review ? state.rounds[state.mode]?.missed : undefined
    if (review && !missed?.length) return
    state.rounds[state.mode] = startRound(state.mode, state.count, missed)
    if (state.mode === 'zhuyin') state.showPinyin = false
  },
  answer(key?: KeyType) {
    const round = state.rounds[state.mode]
    if (!round) return
    answerQuestion(round, state.mode, key)

    if (round.index === round.keys.length && !round.assisted && !round.reviewing) {
      const id = scoreKey(state.mode, round.keys.length)
      state.quizHighScore[id] = Math.max(state.quizHighScore[id] ?? 0, round.score)
    }
  },
})

export const zhuyinModule = useModule<
  IZhuyinState,
  ReturnType<typeof getters>,
  ReturnType<typeof mutations>
>({
  name: 'zhuyin-store',
  version: 12,
  stateInit: () => ({
    mode: 'zhuyin',
    rounds: {},
    count: quizKeys.length,
    quizHighScore: {},
    hideKeyboard: false,
    showPinyin: false,
  }),
  getters,
  mutations,
  plugins: [LocalStoragePlugin],
})
