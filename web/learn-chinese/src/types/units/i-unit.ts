import type { IPhrase, IPhraseSection } from '../phrases'

// PinyinSelect renders like TranslatePhrase, with pinyin options
export type UnitQuestionType =
  'FillInBlank' | 'TranslatePhrase' | 'OrderCharacters' | 'ListenSelect' | 'PinyinSelect'

// Menu answers can play several clips in sequence.
export interface IUnitPhrase extends Omit<IPhrase, 'audio'> {
  audio?: string | string[]
}

export interface IPracticePhrase extends IPhrase {
  blank?: { answer: string; distractors: string[] }
  order?: { words: string[]; distractors: string[] }
}

export interface IUnitQuestion {
  id: string
  type: UnitQuestionType
  phraseId: string
  // display
  displayText?: string // text to show (Chinese or English depending on type)
  // answer
  correctAnswer: string
  options?: string[] // for TranslatePhrase, FillInBlank, ListenSelect
  // FillInBlank
  template?: string // sentence with ___ placeholder
  // OrderCharacters
  wordBank?: string[] // all words (correct + distractors), shuffled
  // audio
  audioText?: string
  // Play audioText when the question appears (respects the audio toggle)
  autoPlay?: boolean
  skippable?: boolean
  // Badge text; defaults to a label for the type
  label?: string
  // Options are Chinese, rendered larger
  optionsZh?: boolean
  // A re-queued copy of a missed question; doesn't count toward the score
  retry?: boolean
}

export interface IUnit extends IPhraseSection {
  titleChinese: string
  description: string
  icon: string
  color: string
  phrases: IPracticePhrase[]
}
