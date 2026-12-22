import type { KeyType } from '@frontend/types'

export type QuizMode = 'zhuyin' | 'pinyin'

export interface IZhuyinQuizState {
  keys: KeyType[]
  index: number
  choices: KeyType[]
  guess: KeyType | null
  missed: KeyType[]
  score: number
  pausedAt?: number
  started: number
  questionStart: number
  elapsed: number
  reviewing: boolean
  assisted: boolean
}
