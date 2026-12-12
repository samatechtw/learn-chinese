import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { splitChoice, ZhuyinDictionary } from './dictionary'

const file = new URL(
  '../../../../frontend/public/zhuyin/mcbopomofo-3.1.1.gz',
  import.meta.url,
)
const dictionary = new ZhuyinDictionary(gunzipSync(readFileSync(file)).toString())

describe('Zhuyin dictionary', () => {
  it('ranks homophones and matches the longest available phrase', () => {
    const [partial] = dictionary.suggest('ㄋㄧ')
    expect(partial.word).toBeUndefined()
    expect(partial.words[0]).toEqual({ word: '你', reading: 'ㄋㄧˇ' })
    expect(dictionary.suggest('ㄋㄧˇ')[0].word).toBe('你')
    const match = dictionary.suggest('ㄋㄧˇ ㄏㄠˇ ㄅ ')
    expect(match.map((g) => g.word)).toEqual(['你好', undefined])
    expect(dictionary.suggest('ㄋ')[0].words).toContainEqual({
      word: '你',
      reading: 'ㄋㄧˇ',
    })
  })

  it('keeps pasted homophones and accepts neutral tone in either position', () => {
    const { reading, choices } = dictionary.convert('妳的')
    expect(
      dictionary
        .suggest(reading, choices)
        .map((group) => group.word)
        .join(''),
    ).toBe('妳的')
    for (const input of ['˙ㄉㄜ', 'ㄉㄜ˙']) {
      expect(dictionary.suggest(input)[0].word).toBe('的')
    }
  })

  it('uses word readings and preserves line breaks, mixed text and unknown characters', () => {
    expect(dictionary.convert('銀行的垃圾，OK!\n行人🙂').reading).toBe(
      'ㄧㄣˊ ㄏㄤˊ ˙ㄉㄜ ㄌㄜˋ ㄙㄜˋ，OK!\nㄒㄧㄥˊ ㄖㄣˊ🙂',
    )
  })

  it('keeps contextual readings when exploring a word by character', () => {
    const { reading, choices } = dictionary.convert('銀行，行人')
    const groups = dictionary.suggest(reading, choices.flatMap(splitChoice))
    expect(groups.map((g) => g.match?.reading)).toEqual([
      'ㄧㄣˊ',
      'ㄏㄤˊ',
      'ㄒㄧㄥˊ',
      'ㄖㄣˊ',
    ])
    expect(groups.map((g) => g.word).join('')).toBe('銀行行人')
  })

  it('keeps adjacent Chinese and Zhuyin separate and respects line breaks', () => {
    expect(dictionary.suggest('ㄋㄧˇ\nㄏㄠˇ')).toHaveLength(2)
    expect(dictionary.convert('你ㄏㄠˇ').reading).toBe('ㄋㄧˇ ㄏㄠˇ')
  })
})
