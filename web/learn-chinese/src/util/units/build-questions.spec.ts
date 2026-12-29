import { expect, it } from 'vitest'
import { allUnits, buildUnitQuestions } from './index'

it.each(allUnits)('$title exercises use the phrases on the review cards', (unit) => {
  const byText = new Map(unit.phrases.map((phrase) => [phrase.zh, phrase]))
  expect(byText.size).toBe(unit.phrases.length)

  const questions = buildUnitQuestions(unit, ['FillInBlank', 'OrderCharacters'])
  expect(new Set(questions.map((q) => q.type))).toEqual(
    new Set(['FillInBlank', 'OrderCharacters']),
  )
  for (const question of questions) {
    const phrase = byText.get(question.phraseId)!
    expect(question.displayText).toBe(phrase.en)
    if (question.type === 'FillInBlank') {
      expect(question.template).toContain('___')
      expect(question.template!.replace('___', question.correctAnswer)).toBe(phrase.zh)
    } else {
      expect(question.correctAnswer).toBe(phrase.zh.replace(/[。？！]$/, ''))
    }
  }
})
