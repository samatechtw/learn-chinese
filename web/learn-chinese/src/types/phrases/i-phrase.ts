export interface IPhrase {
  // Traditional (Taiwanese) Mandarin text
  zh: string
  // English translation / meaning
  en: string
  // Pinyin with tone marks
  pinyin: string
  // Text sent to TTS when `zh` can't be read as printed (醡醬麵 → 炸醬麵, 9粒 → 九粒)
  audio?: string
}

export interface IPhraseSection {
  // Stable id, used for collapse state
  id: string
  // Section heading (English)
  title: string
  phrases: IPhrase[]
}
