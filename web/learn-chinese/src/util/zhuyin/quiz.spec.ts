import { describe, expect, it } from 'vitest'
import { answerQuestion, quizKeys, startRound } from './quiz'
import { zhuyinSymbols } from './zhuyin-symbols'

describe('Zhuyin quiz', () => {
  it('offers four distinct readings for each non-tone symbol', () => {
    const round = startRound('pinyin', quizKeys.length)
    expect(new Set(round.keys).size).toBe(37)
    for (const answer of round.keys) {
      const readings = round.choices.map((key) => zhuyinSymbols[key]!.p)
      expect(readings).toHaveLength(4)
      expect(new Set(readings).size).toBe(4)
      expect(readings.every((p) => /^[a-z]+$/.test(p))).toBe(true)
      expect(round.choices).toContain(answer)
      answerQuestion(round, 'pinyin', answer)
      answerQuestion(round, 'pinyin')
    }
    expect(round.index).toBe(37)
    expect(round.missed).toEqual([])
  })

  it('requires correction even on the last question and reviews only misses', () => {
    const round = startRound('pinyin', 1)
    const other = round.choices.find((key) => key !== round.keys[0])!
    answerQuestion(round, 'pinyin', other)
    answerQuestion(round, 'pinyin', other)
    answerQuestion(round, 'pinyin')
    expect(round.index).toBe(0)
    expect(round.missed).toEqual(round.keys)
    answerQuestion(round, 'pinyin', round.keys[0])
    expect(round.index).toBe(1)
    expect(round.score).toBe(0)

    const review = startRound('pinyin', 37, round.missed)
    expect(review.keys).toEqual(round.keys)
    expect(review.choices).toHaveLength(4)
    answerQuestion(review, 'pinyin', review.keys[0])
    expect(review.score).toBe(0)
    expect(review.missed).toEqual([])
  })

  it('ignores tone keys and awards points once for a correct first try', () => {
    const round = startRound('zhuyin', 5)
    answerQuestion(round, 'zhuyin', '3')
    expect(round.guess).toBeNull()
    round.questionStart -= 6000
    answerQuestion(round, 'zhuyin', round.keys[0])
    answerQuestion(round, 'zhuyin', round.keys[0])
    expect(round.score).toBe(5)
    expect(round.index).toBe(1)
  })
})
