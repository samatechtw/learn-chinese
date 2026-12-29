import { shuffleArray as shuffle } from '@frontend/util/misc'
import type { IUnit, IUnitQuestion, UnitQuestionType } from '@learn-chinese/types'

function choices(pool: string[], answer: string) {
  const others = shuffle(pool.filter((option) => option !== answer)).slice(0, 3)
  return shuffle([answer, ...others])
}

export function buildUnitQuestions(
  { phrases }: IUnit,
  enabledTypes: UnitQuestionType[],
): IUnitQuestion[] {
  const questions: IUnitQuestion[] = []
  const chinese = phrases.map((p) => p.zh)
  const english = phrases.map((p) => p.en)

  if (enabledTypes.includes('TranslatePhrase')) {
    for (const { zh, en, audio } of shuffle(phrases).slice(0, 8)) {
      questions.push({
        id: `translate-ce-${zh}`,
        type: 'TranslatePhrase',
        phraseId: zh,
        audioText: audio ?? zh,
        displayText: zh,
        correctAnswer: en,
        options: choices(english, en),
      })
    }
    for (const { zh, en, audio } of shuffle(phrases).slice(0, 5)) {
      questions.push({
        id: `translate-ec-${zh}`,
        type: 'TranslatePhrase',
        phraseId: zh,
        audioText: audio ?? zh,
        displayText: en,
        correctAnswer: zh,
        options: choices(chinese, zh),
      })
    }
  }

  if (enabledTypes.includes('FillInBlank')) {
    for (const { zh, en, blank, audio } of shuffle(phrases)) {
      if (!blank) continue
      questions.push({
        id: `fill-${zh}`,
        type: 'FillInBlank',
        phraseId: zh,
        audioText: audio ?? zh,
        template: zh.replace(blank.answer, '___'),
        displayText: en,
        correctAnswer: blank.answer,
        options: shuffle([blank.answer, ...blank.distractors]),
      })
    }
  }

  if (enabledTypes.includes('OrderCharacters')) {
    for (const { zh, en, order, audio } of shuffle(phrases)) {
      if (!order) continue
      questions.push({
        id: `order-${zh}`,
        type: 'OrderCharacters',
        phraseId: zh,
        audioText: audio ?? zh,
        displayText: en,
        correctAnswer: order.words.join(''),
        wordBank: shuffle([...order.words, ...order.distractors]),
      })
    }
  }

  if (enabledTypes.includes('ListenSelect')) {
    for (const { zh, pinyin, audio } of shuffle(phrases).slice(0, 5)) {
      questions.push({
        id: `listen-${zh}`,
        type: 'ListenSelect',
        phraseId: zh,
        audioText: audio ?? zh,
        displayText: pinyin,
        correctAnswer: zh,
        options: choices(chinese, zh),
        skippable: true,
      })
    }
  }

  return questions
}
