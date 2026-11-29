import { describe, expect, it } from 'vitest'
import type { IMenu } from '../../types/menus'
import { dumplingMenu } from './dumpling-menu'
import { menuAudioTexts, orderLineText } from './menu-audio'
import { validateMenu } from './validate-menu'

const clone = (): IMenu => structuredClone(dumplingMenu)

const withTerm = (id: string, patch: Partial<IMenu['terms'][number]>): IMenu => {
  const menu = clone()
  const term = menu.terms.find((t) => t.id === id)!
  Object.assign(term, patch)
  return menu
}

describe('validateMenu', () => {
  it('accepts the dumpling menu', () => {
    expect(validateMenu(dumplingMenu)).toEqual([])
  })

  const lessonTerms = dumplingMenu.lessons.flatMap((lesson) =>
    lesson.terms.map((termId) => ({ lessonId: lesson.id, termId })),
  )

  it.each(lessonTerms)('fails when $termId is removed from $lessonId', (entry) => {
    const menu = clone()
    const lesson = menu.lessons.find((l) => l.id === entry.lessonId)!
    lesson.terms = lesson.terms.filter((id) => id !== entry.termId)
    expect(validateMenu(menu)).not.toEqual([])
  })

  it('flags pinyin that does not match the spoken characters', () => {
    const errors = validateMenu(withTerm('niurou', { pinyin: 'niúròu' }))
    expect(errors.some((e) => e.includes('"niurou"') && e.includes('syllables'))).toBe(
      true,
    )
  })

  it('checks pinyin against the audio text, not the printed digits', () => {
    const errors = validateMenu(withTerm('mei-wan-9-li', { audio: undefined }))
    expect(errors.some((e) => e.includes('"mei-wan-9-li"'))).toBe(true)
  })

  it('flags parts that do not join to the term', () => {
    const errors = validateMenu(
      withTerm('suanla-tangmian', { parts: ['suanla', 'mian'] }),
    )
    expect(errors.some((e) => e.includes('parts join to "酸辣麵"'))).toBe(true)
  })

  it('flags a price with no number term', () => {
    const menu = clone()
    menu.sections[0].rows[0].price = 76
    expect(validateMenu(menu)).toContain(
      'Price 76 has no number term taught in any lesson',
    )
  })

  it('flags unknown ids', () => {
    const menu = clone()
    menu.sections[1].rows[0].unit = 'nope'
    expect(validateMenu(menu).some((e) => e.includes('Unknown term "nope"'))).toBe(true)
  })

  it('flags a part taught after the dish that uses it', () => {
    const menu = clone()
    const dumplings = menu.lessons[1]
    dumplings.terms = dumplings.terms.filter((id) => id !== 'jiaozi')
    menu.lessons[4].terms.push('jiaozi')
    expect(validateMenu(menu)).toContain(
      'Term "jiaozi-lei" uses part "jiaozi" before it\'s taught',
    )
  })
})

describe('menu audio', () => {
  it('speaks orders with 兩 and the order unit', () => {
    const [sanxian] = dumplingMenu.sections[0].rows
    const suanlaLarge = dumplingMenu.sections[2].rows[2]
    expect(orderLineText(dumplingMenu, sanxian, 2)).toBe('兩份三鮮水餃')
    expect(orderLineText(dumplingMenu, suanlaLarge, 1)).toBe('一碗大的酸辣湯')
  })

  it('lists each audio text once, with overrides instead of printed digits', () => {
    const texts = menuAudioTexts(dumplingMenu)
    expect(new Set(texts).size).toBe(texts.length)
    expect(texts).toContain('炸醬麵')
    expect(texts).toContain('每碗九粒')
    expect(texts).toContain('兩盅')
    expect(texts).not.toContain('醡醬麵')
    expect(texts).not.toContain('每碗9粒')
  })
})
