import type { IPhrase } from '../phrases'
import type { IUnitPhrase, IUnitQuestion, UnitQuestionType } from '../units'

// field: printed form text (headers, columns, section bars)
// part: a building block of dish names, taught before the dishes that use it
// dish: a menu row
// unit / detail: measure words and portion notes (碗, 每碗9粒)
// number: numerals, prices, and the phone number
export type MenuTermKind = 'field' | 'part' | 'dish' | 'unit' | 'detail' | 'number'

export type MenuSkill = 'meaning' | 'recall' | 'pinyin' | 'listen' | 'build'

// How pronunciations are shown: pinyin, or 注音 converted from the pinyin
export type MenuReading = 'pinyin' | 'zhuyin'

// Extends IPhrase ({ zh, en, pinyin, audio }) so PhraseItem can render it as a learn card.
export interface IMenuTerm extends IPhrase {
  id: string
  kind: MenuTermKind
  // Term ids whose `zh` concatenate to this term's `zh`: 牛肉湯麵 = 牛肉 + 湯麵
  parts?: string[]
  // Shown on the learn card and in explore mode
  note?: string
  // Numeric value of a number term, matched against the prices printed on the sheet
  value?: number
  // Taught, but not printed on the sheet (內用 / 外帶)
  bonus?: boolean
}

export interface IMenuRow {
  // Dish term id
  term: string
  // Term printed after the name: 三鮮水餃 一份
  suffix?: string
  // 大 / 小 term id, rendered as 酸辣湯(大)
  size?: string
  // NT$
  price?: number
  // Term printed in the 數量 column: 碗 / 份 / 包 / 盅 (or 10粒)
  unit?: string
  // Detail term printed small after the name: 每碗9粒
  detail?: string
  // Measure word term id used when ordering, if `unit` isn't one (三鮮水餃 → 份)
  orderUnit?: string
  // Spoken dish name when ordering, if not the dish's own audio (大的酸辣湯)
  orderAs?: string
}

export interface IMenuSection {
  // Section header term id: 餃子類
  term: string
  rows: IMenuRow[]
  // Empty ruled rows printed at the end of the section
  blankRows?: number
}

export interface IMenuHeader {
  // Title line terms: 老楊家水餃 + 點菜單
  title: string[]
  // 外送專線
  phoneLabel: string
  // 2928-7807
  phone: string
  // 桌號
  tableNo: string
  // 四十年老店
  tagline: string
  // 品名 / 單價 / 數量 / 小計
  columns: string[]
  // 總計
  total: string
}

export interface IMenuLesson {
  id: string
  title: string
  titleChinese: string
  intro?: string
  // Taught and tested
  terms: string[]
  // Earlier terms mixed back in
  review?: string[]
  // Menu-hunt questions mixed into each run
  hunts?: number
  // The capstone: orders and hunts on the sheet, no new terms
  capstone?: boolean
}

export interface IMenu {
  id: string
  title: string
  titleChinese: string
  description: string
  icon: string
  color: string
  // Photo of the printed sheet, attached in util/menus/index.ts
  photo?: string
  header: IMenuHeader
  sections: IMenuSection[]
  terms: IMenuTerm[]
  lessons: IMenuLesson[]
}

// Per-term, per-skill answer counts. A skill is mastered once `correct` > 0, i.e.
// once it has been answered correctly on the first try.
export interface IMenuSkillStats {
  correct: number
  missed: number
}

export type IMenuTermProgress = Partial<Record<MenuSkill, IMenuSkillStats>>

// Keyed by term id
export type IMenuProgress = Record<string, IMenuTermProgress>

export type MenuQuestionType = UnitQuestionType | 'MenuHunt' | 'MenuOrder'

export interface IMenuOrderLine {
  // Row key from menuRows(): `${section}-${row}`
  rowKey: string
  qty: number
}

export interface IMenuOrder {
  lines: IMenuOrderLine[]
  total: number
  // Pre-warmable clips played in sequence: ['兩碗', '酸辣湯麵', '一份', '三鮮水餃']
  audio: string[]
  // The spoken order: 兩碗酸辣湯麵，一份三鮮水餃
  text: string
  // Near-miss totals offered after the quantities are marked
  totalOptions: number[]
}

export interface IMenuQuestion extends Omit<IUnitQuestion, 'type'> {
  type: MenuQuestionType
  // The term × skill pair this question tests (absent for hunts and orders)
  termId?: string
  skill?: MenuSkill
  // A pair from an earlier lesson, mixed back in
  review?: boolean
  // Shown on the result card; defaults to the term
  reveal?: IUnitPhrase
  // MenuOrder
  order?: IMenuOrder
}
