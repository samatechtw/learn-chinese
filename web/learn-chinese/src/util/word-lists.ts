import { parse } from 'csv-parse/browser/esm/sync'
import { wordMeaning } from './word-meanings'
import { loadZhuyinDictionary } from './zhuyin/dictionary'
import { pinyinToZhuyin, zhuyinToPinyin } from './zhuyin/pinyin-to-zhuyin'

export interface Word {
  word: string
  reading: string
  meaning: string
}

export interface WordList {
  name: string
  public: boolean
  words: Word[]
}

export interface ListSummary {
  id: string
  name: string
  public: boolean
  mine: boolean
  count: number
  builtin?: boolean
}

/** BreezyVoice can cut short words off without an explicit final syllable. */
export function typingAudio({ word, reading }: Word) {
  // Only annotate the last character. Mid-word annotations drop characters.
  if (!/^\p{Script=Han}{1,3}$/u.test(word)) return word
  const syllables = reading.split(' ')
  if (syllables.length !== [...word].length) return word
  const match = /^(˙?)([ㄅ-ㄩ]+)([ˊˇˋ]?)$/.exec(syllables[syllables.length - 1])
  if (!match) return word
  const [, neutral, body, accent] = match
  const tone = neutral ? 5 : accent ? 'ˊˇˋ'.indexOf(accent) + 2 : 1
  return `${word}[:${body}${tone}]`
}

export function validWord({ word, reading, meaning }: Word) {
  return (
    word.trim().length > 0 &&
    word.length <= 32 &&
    meaning.length <= 200 &&
    reading.length <= 160 &&
    reading.split(' ').every((s) => /^(?:˙[ㄅ-ㄩ]{1,3}|[ㄅ-ㄩ]{1,3}[ˊˇˋ]?)$/.test(s))
  )
}

export async function importWords(text: string, current: Word[]) {
  const rows: string[][] = parse(text, {
    bom: true,
    trim: true,
    skip_empty_lines: true,
    relax_column_count: true,
    delimiter: text.split(/\r?\n/, 1)[0].includes('\t') ? '\t' : ',',
  })
  const header = rows[0] ?? []
  const wordColumn = header.findIndex((v) =>
    /^(word|phrase|chinese|hanzi|traditional|中文)$/i.test(v),
  )
  const readingColumn = header.findIndex((v) =>
    /^(reading|zhuyin|pinyin|注音|拼音)$/i.test(v),
  )
  const meaningColumn = header.findIndex((v) =>
    /^(meaning|definition|english|translation|英文)$/i.test(v),
  )
  const named = wordColumn >= 0 && (readingColumn >= 0 || meaningColumn >= 0)
  if (named || /^(word|phrase|chinese|hanzi|traditional)$/i.test(header[0])) rows.shift()
  const entries: Word[] = []
  for (const row of rows) {
    const [word, value, meaning] = (
      named
        ? [row[wordColumn], row[readingColumn], row[meaningColumn]]
        : [row[0], row[1], row[2]]
    ).map((v) => v?.trim() ?? '')
    if (!word || (!named && row.length > 3) || word.length > 32 || meaning.length > 200)
      throw new Error(
        'Check the columns for “' + word + '”. Use Chinese, reading, meaning.',
      )
    entries.push({ word, reading: value, meaning })
  }
  const result = collectWords(entries, current)
  for (const item of result.added) {
    // Keep punctuation on the card but omit it from the typing answer.
    const text = (item.reading || item.word).replace(/[\p{P}\s]+/gu, ' ').trim()
    item.reading = item.reading
      ? pinyinToZhuyin(text.normalize())
      : (await loadZhuyinDictionary()).convert(text).reading
  }
  return result
}

export function collectWords(entries: Word[], current: Word[]) {
  const seen = new Set(current.map((w) => w.word))
  const added = entries.filter(({ word }) => {
    if (seen.has(word)) return false
    seen.add(word)
    return true
  })
  if (current.length + added.length > 3000)
    throw new Error('Lists can hold up to 3,000 entries.')
  return { added, duplicates: entries.length - added.length }
}

function plainPinyin(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\p{M}\s'’1-5-]/gu, '')
    .replaceAll('v', 'u')
}

export function filterWords<T extends Word>(words: T[], filter: string): T[] {
  const query = filter.trim().toLowerCase()
  if (!query) return words
  const pinyin = plainPinyin(query)
  return words.filter(
    (item) =>
      item.word.toLowerCase().includes(query) ||
      wordMeaning(item).toLowerCase().includes(query) ||
      item.reading.includes(query) ||
      (pinyin.length > 0 && plainPinyin(zhuyinToPinyin(item.reading)).includes(pinyin)),
  )
}

// Keep hidden words in their original slots when reordering search results.
export function reorderVisible<T>(words: T[], order: T[]): T[] {
  if (words.length === order.length) return order
  const visible = new Set(order)
  let index = 0
  return words.map((word) => (visible.has(word) ? order[index++] : word))
}
