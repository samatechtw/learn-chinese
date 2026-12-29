import { expect, test, vi } from 'vitest'
import {
  collectWords,
  filterWords,
  importWords,
  reorderVisible,
  typingAudio,
  validWord,
} from './word-lists'
vi.mock('./zhuyin/dictionary', () => ({
  loadZhuyinDictionary: async () => ({ convert: () => ({ reading: 'ㄔㄚˊ' }) }),
}))
test('imports quoted CSV and skips existing and repeated words', async () => {
  const { added, duplicates } = await importWords(
    'word,reading,meaning\n你好,nǐ hǎo,"hello, hi"\n你好\n茶',
    [{ word: '茶', reading: 'ㄔㄚˊ', meaning: '' }],
  )
  expect(added).toEqual([{ word: '你好', reading: 'ㄋㄧˇ ㄏㄠˇ', meaning: 'hello, hi' }])
  expect(duplicates).toBe(2)
})
test('looks up plain text and flags unplayable TSV readings', async () => {
  expect((await importWords('茶', [])).added[0].reading).toBe('ㄔㄚˊ')
  const { added } = await importWords('茶\tㄔㄚˊ\ttea\n水\t?\twater', [])
  expect(added.map(validWord)).toEqual([true, false])
})

test('recognizes flashcard columns and fills missing readings', async () => {
  const { added } = await importWords('English,Traditional\ntea,茶', [])
  expect(added).toEqual([{ word: '茶', reading: 'ㄔㄚˊ', meaning: 'tea' }])
})

test('reorders matching words without moving hidden rows', () => {
  const words = ['Tea', 'Water', 'Green tea'].map((meaning) => ({
    word: meaning,
    reading: '',
    meaning,
  }))
  const shown = filterWords(words, 'TEA')
  expect(reorderVisible(words, shown.reverse())).toEqual([words[2], words[1], words[0]])
})

test('searches a phrase by text, reading, Pinyin or meaning', async () => {
  const { added } = await importWords(
    'Phrase,Pinyin,English\n你好嗎？,nǐ hǎo ma?,How are you?',
    [],
  )
  expect(added[0].reading).toBe('ㄋㄧˇ ㄏㄠˇ ˙ㄇㄚ')
  for (const query of ['你好', 'ㄏㄠˇ', 'Nǐ Hǎo', 'nihaoma', 'ni3 hao3', 'HOW ARE']) {
    expect(filterWords(added, query)).toHaveLength(1)
  }
  expect(filterWords(added, 'bye')).toHaveLength(0)
})

test('preserves existing entries and source order when appending', () => {
  const tea = { word: '茶', reading: 'ㄔㄚˊ', meaning: 'tea' }
  const water = { word: '水', reading: 'ㄕㄨㄟˇ', meaning: 'water' }
  const entries = [water, tea]
  expect(collectWords(entries, [tea])).toEqual({ added: [water], duplicates: 1 })
  expect(collectWords(entries, [])).toEqual({ added: entries, duplicates: 0 })
  expect(() => collectWords(entries, Array(3000).fill(tea))).toThrow('3,000')
})

test('uses the final Zhuyin reading for short typing prompts', () => {
  const audio = (word: string, reading: string) =>
    typingAudio({ word, reading, meaning: '' })
  expect(audio('那', 'ㄋㄚˋ')).toBe('那[:ㄋㄚ4]')
  expect(audio('中午', 'ㄓㄨㄥ ㄨˇ')).toBe('中午[:ㄨ3]')
  expect(audio('他', 'ㄊㄚ')).toBe('他[:ㄊㄚ1]')
  expect(audio('我們', 'ㄨㄛˇ ˙ㄇㄣ')).toBe('我們[:ㄇㄣ5]')
  expect(audio('你好嗎？', 'ㄋㄧˇ ㄏㄠˇ ˙ㄇㄚ')).toBe('你好嗎？')
})
