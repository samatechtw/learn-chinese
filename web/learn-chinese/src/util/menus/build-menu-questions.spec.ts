import { describe, expect, it } from 'vitest'
import type { IMenuProgress, IMenuQuestion } from '../../types/menus'
import {
  buildMenuRun,
  buildOrder,
  formatOrderAnswer,
  lessonPairs,
  lessonStatus,
  RUN_CAP,
} from './build-menu-questions'
import { dumplingMenu as menu } from './dumpling-menu'
import { menuRows, rowPriceAnswer } from './menu-rows'

const lesson = (id: string) => menu.lessons.find((l) => l.id === id)!

const optionTypes = new Set(['TranslatePhrase', 'PinyinSelect', 'ListenSelect'])

const checkOptions = (q: IMenuQuestion) => {
  if (!optionTypes.has(q.type)) return
  expect(q.options, q.id).toContain(q.correctAnswer)
  expect(q.options!.length, q.id).toBe(4)
  expect(new Set(q.options).size, q.id).toBe(4)
}

describe('buildMenuRun', () => {
  it.each(menu.lessons.filter((l) => !l.capstone).map((l) => l.id))(
    'builds a capped run with valid options for %s',
    (id) => {
      for (let i = 0; i < 20; i += 1) {
        const run = buildMenuRun(menu, lesson(id), {})
        expect(run.length).toBeGreaterThan(0)
        expect(run.length).toBeLessThanOrEqual(RUN_CAP)
        run.forEach(checkOptions)
        for (const q of run.filter((q) => q.type === 'OrderCharacters')) {
          // The parts in the bank spell the answer
          expect(q.wordBank!.join('').length).toBeGreaterThanOrEqual(
            q.correctAnswer.length,
          )
        }
      }
    },
  )

  it('draws new pairs first, then the most missed', () => {
    const noodles = lesson('noodles')
    const pairs = lessonPairs(menu, noodles)
    const progress: IMenuProgress = {}
    // Master everything except two pairs, one missed more than the other
    for (const { term, skill } of pairs) {
      progress[term.id] = { ...progress[term.id], [skill]: { correct: 1, missed: 0 } }
    }
    progress['mian'] = { ...progress['mian'], meaning: { correct: 0, missed: 1 } }
    progress['rousi'] = { ...progress['rousi'], pinyin: { correct: 0, missed: 3 } }
    const run = buildMenuRun(menu, noodles, progress).filter((q) => q.skill && !q.review)
    expect(run.map((q) => `${q.termId}:${q.skill}`).sort()).toEqual([
      'mian:meaning',
      'rousi:pinyin',
    ])
  })

  it('reports lesson mastery', () => {
    const numbers = lesson('numbers')
    expect(lessonStatus(menu, numbers, {}, false)).toMatchObject({
      mastered: 0,
      done: false,
    })
    const progress: IMenuProgress = {}
    for (const { term, skill } of lessonPairs(menu, numbers)) {
      progress[term.id] = { ...progress[term.id], [skill]: { correct: 1, missed: 0 } }
    }
    expect(lessonStatus(menu, numbers, progress, false).done).toBe(true)
  })

  it('builds the capstone from 5 orders and 5 hunts', () => {
    const run = buildMenuRun(menu, lesson('order'), {})
    expect(run.filter((q) => q.type === 'MenuOrder')).toHaveLength(5)
    expect(run.filter((q) => q.type === 'MenuHunt')).toHaveLength(5)
  })

  it('never asks two capstone hunts about the same row or field', () => {
    for (let i = 0; i < 50; i += 1) {
      const hunts = buildMenuRun(menu, lesson('order'), {}).filter(
        (q) => q.type === 'MenuHunt',
      )
      const targets = hunts.map((q) => q.correctAnswer.split(' ')[0])
      expect(new Set(targets).size).toBe(targets.length)
    }
  })

  it('ties a price hunt to its own row', () => {
    for (let i = 0; i < 50; i += 1) {
      const priceHunts = buildMenuRun(menu, lesson('order'), {}).filter((q) =>
        q.displayText?.endsWith('多少錢？'),
      )
      for (const q of priceHunts) {
        const row = menuRows(menu).find((r) => q.displayText === `${r.name} 多少錢？`)!
        expect(q.correctAnswer).toBe(rowPriceAnswer(menu, row.row))
      }
    }
  })
})

describe('buildOrder', () => {
  const rows = new Map(menuRows(menu).map((r) => [r.key, r]))

  it('totals match a hand-computed sum', () => {
    for (let i = 0; i < 200; i += 1) {
      const { order, correctAnswer } = buildOrder(menu)
      const sum = order!.lines.reduce(
        (acc, line) => acc + rows.get(line.rowKey)!.row.price! * line.qty,
        0,
      )
      expect(order!.total).toBe(sum)
      expect(order!.lines.length).toBeGreaterThanOrEqual(2)
      expect(order!.lines.length).toBeLessThanOrEqual(3)
      expect(order!.totalOptions).toContain(sum)
      expect(new Set(order!.totalOptions).size).toBe(order!.totalOptions.length)
      const quantities = Object.fromEntries(order!.lines.map((l) => [l.rowKey, l.qty]))
      expect(formatOrderAnswer(menu, quantities, sum)).toBe(correctAnswer)
      // Never 二 before a measure word, and 小菜一律 (no unit) is never ordered
      expect(order!.text).not.toMatch(/二[碗份包盅]/)
      expect(order!.text).not.toContain('小菜一律')
    }
  })

  it('formats known orders', () => {
    // 兩碗酸辣湯麵 (85) + 一份三鮮水餃 (75) = 245
    const suanla = menuRows(menu).find((r) => r.dish.id === 'suanla-tangmian')!
    const sanxian = menuRows(menu).find((r) => r.dish.id === 'sanxian-shuijiao')!
    expect(formatOrderAnswer(menu, { [suanla.key]: 2, [sanxian.key]: 1 }, 245)).toBe(
      '三鮮水餃 ×1、酸辣湯麵 ×2 → $245',
    )
  })
})
