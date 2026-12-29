import type { IPracticePhrase } from '../../types/units'

/** Spaces mark word tiles. Keep sentence punctuation on the card and off the tiles. */
export function ordered(phrase: IPracticePhrase, distractors: string[]): IPracticePhrase {
  const words = phrase.zh.replace(/[。？！]$/, '').split(' ')
  return { ...phrase, zh: phrase.zh.replaceAll(' ', ''), order: { words, distractors } }
}
