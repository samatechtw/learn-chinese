import { IBasicCardStats } from '@frontend/types'
import {
  IZhuyinTypingRecord,
  IZhuyinTypingState,
  IZhuyinTypingDifficulty,
  IZhuyinTypingOptions,
} from '@learn-chinese/types'
import { LocalStoragePlugin, useModule } from '@samatech/vue-store'

export interface IZhuyinTypingStoreState {
  cardStats: Record<string, IBasicCardStats>
  typingOptions: IZhuyinTypingOptions
  state: IZhuyinTypingState | null
  typingDifficulty: IZhuyinTypingDifficulty
  typingPlays: number
}

const defaultTyping = (): IZhuyinTypingState => {
  return {
    index: 0,
    characters: [],
    incorrect: [],
    questionMistakes: 0,
    start: Date.now(),
    end: 0,
    questionStart: Date.now(),
    questionTime: 0,
    questionState: 'init',
    showPinyin: false,
  }
}

const getters = (state: IZhuyinTypingStoreState) => ({
  typingRecord: (): IZhuyinTypingRecord => ({
    difficulty: state.typingDifficulty,
    plays: state.typingPlays,
  }),
})

const mutations = (state: IZhuyinTypingStoreState) => ({
  setStats(id: string, stats: IBasicCardStats) {
    state.cardStats[id] = stats
  },
  setTypingOptions(options: Partial<IZhuyinTypingOptions>) {
    state.typingOptions = { ...state.typingOptions, ...options }
  },
  clearTyping() {
    state.state = null
  },
  typingComplete() {
    const prev = state.state ?? defaultTyping()
    state.state = { ...prev, questionState: 'complete', end: Date.now() }
    state.typingPlays = state.typingPlays + 1
  },
  setTyping(typing: Partial<IZhuyinTypingState>) {
    const prev = state.state ?? defaultTyping()
    state.state = { ...prev, ...typing }
  },
  recordMistake() {
    const prev = state.state ?? defaultTyping()
    const prevCount = prev.questionMistakes ?? 0
    state.state = { ...prev, questionMistakes: prevCount + 1 }
  },
})

export const zhuyinTypingModule = useModule<
  IZhuyinTypingStoreState,
  ReturnType<typeof getters>,
  ReturnType<typeof mutations>
>({
  name: 'zhuyin-typing-store',
  version: 13,
  stateInit: () => ({
    cardStats: {},
    state: null,
    typingDifficulty: {},
    typingPlays: 0,
    typingOptions: {
      hideKeyboard: false,
      listId: '',
      order: 'random',
      count: 'all',
      hint: 5,
      showPinyin: false,
    },
  }),
  getters,
  mutations,
  plugins: [LocalStoragePlugin],
})
