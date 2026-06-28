import { InjectionKey } from 'vue'

// Provided by the Phrases tool so every nested phrase card can react to
// flashcard mode (and the "flip all" buttons) without prop drilling.
export interface FlashcardState {
  enabled: boolean
  flipAllToken: number
  // Target side for the most recent "flip all". false = Chinese, true = English.
  flipAllTo: boolean
  // Whether pinyin is shown on the Chinese side of each card.
  showPinyin: boolean
}

export const FlashcardKey: InjectionKey<FlashcardState> = Symbol('phrase-flashcard')
