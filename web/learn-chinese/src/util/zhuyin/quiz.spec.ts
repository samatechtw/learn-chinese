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
    expect(round.correctCount).toBe(37)
  })

  it('queues each miss once and scores only the original questions', () => {
    const round = startRound('pinyin', 2)
    const [first, second] = round.keys
    function missAndCorrect() {
      const other = round.choices.find((key) => key !== first)!
      answerQuestion(round, 'pinyin', other)
      answerQuestion(round, 'pinyin', other)
      answerQuestion(round, 'pinyin')
      expect(round.guess).toBe(other)
      answerQuestion(round, 'pinyin', first)
    }

    missAndCorrect()
    expect(round.keys).toEqual([first, second, first])
    answerQuestion(round, 'pinyin', second)
    answerQuestion(round, 'pinyin')
    const score = round.score
    missAndCorrect()
    expect(round.keys).toEqual([first, second, first, first])
    answerQuestion(round, 'pinyin', first)
    answerQuestion(round, 'pinyin')
    expect(round.index).toBe(4)
    expect(round.originalCount).toBe(2)
    expect(round.correctCount).toBe(1)
    expect(round.score).toBe(score)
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
