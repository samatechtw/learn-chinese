import { QuestionState } from '@frontend/types'

export type TypingOrder = 'random' | 'difficult' | 'list'

export type ZhuyinTypingCount = 'all' | '10' | '25' | '50' | '100'

export type ZhuyinTypingHint = 'never' | 'always' | number

export interface IZhuyinTypingOptions {
  hideKeyboard: boolean
  listId: string
  order: TypingOrder
  count: ZhuyinTypingCount
  hint: ZhuyinTypingHint
  showPinyin: boolean
}

export interface IZhuyinTypingState {
  index: number
  characters: string[]
  incorrect: string[]
  start: number
  end: number
  questionStart: number
  questionTime: number
  questionState: QuestionState
  questionMistakes: number
  showPinyin: boolean
}

export type IZhuyinTypingDifficulty = Partial<Record<string, number>>

export interface IZhuyinTypingRecord {
  difficulty: IZhuyinTypingDifficulty
  plays: number
}
