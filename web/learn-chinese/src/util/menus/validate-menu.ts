import type { IMenu, IMenuTerm } from '../../types/menus'

// Consistency checks for a menu module's data; returns one message per problem.
// The coverage check is the module's promise: everything printed on the sheet is
// taught in some lesson. Alias-free so it runs under plain tsx and vitest alike.

const hanCount = (text: string): number =>
  Array.from(text).filter((c) => /\p{Script=Han}/u.test(c)).length

const syllableCount = (pinyin: string): number =>
  pinyin.trim().split(/\s+/).filter(Boolean).length

// Every term id printed on the sheet, with where it's printed.
const sheetTermRefs = (menu: IMenu): { id: string; where: string }[] => {
  const { header } = menu
  const refs = [
    ...header.title.map((id) => ({ id, where: 'header title' })),
    { id: header.phoneLabel, where: 'header phoneLabel' },
    { id: header.phone, where: 'header phone' },
    { id: header.tableNo, where: 'header tableNo' },
    { id: header.tagline, where: 'header tagline' },
    ...header.columns.map((id) => ({ id, where: 'header columns' })),
    { id: header.total, where: 'header total' },
  ]
  for (const section of menu.sections) {
    refs.push({ id: section.term, where: 'section' })
    section.rows.forEach((row, i) => {
      const where = `${section.term} row ${i + 1}`
      refs.push({ id: row.term, where })
      for (const field of ['suffix', 'size', 'unit', 'detail'] as const) {
        const id = row[field]
        if (id) {
          refs.push({ id, where: `${where} ${field}` })
        }
      }
    })
  }
  return refs
}

export function validateMenu(menu: IMenu): string[] {
  const errors: string[] = []
  const terms = new Map<string, IMenuTerm>()
  for (const term of menu.terms) {
    if (terms.has(term.id)) {
      errors.push(`Duplicate term id "${term.id}"`)
    }
    terms.set(term.id, term)
  }
  const exists = (id: string, where: string) => {
    if (!terms.has(id)) {
      errors.push(`Unknown term "${id}" referenced by ${where}`)
      return false
    }
    return true
  }

  // Lesson index where each term is taught (first lesson wins).
  const taughtIn = new Map<string, number>()
  menu.lessons.forEach((lesson, index) => {
    if (lesson.capstone && lesson.terms.length > 0) {
      errors.push(`Capstone lesson "${lesson.id}" should have no terms`)
    }
    if (!lesson.capstone && lesson.terms.length === 0) {
      errors.push(`Lesson "${lesson.id}" has no terms`)
    }
    const zhSeen = new Set<string>()
    for (const id of lesson.terms) {
      if (!exists(id, `lesson "${lesson.id}"`)) {
        continue
      }
      const { zh } = terms.get(id)!
      if (zhSeen.has(zh)) {
        errors.push(`Lesson "${lesson.id}" has two terms with zh "${zh}"`)
      }
      zhSeen.add(zh)
      if (!taughtIn.has(id)) {
        taughtIn.set(id, index)
      }
    }
  })
  menu.lessons.forEach((lesson, index) => {
    for (const id of lesson.review ?? []) {
      if (!exists(id, `lesson "${lesson.id}" review`)) {
        continue
      }
      const taught = taughtIn.get(id)
      if (taught === undefined || taught >= index) {
        errors.push(
          `Lesson "${lesson.id}" reviews "${id}", which isn't taught in an earlier lesson`,
        )
      }
    }
  })

  // Coverage: everything printed on the sheet is taught somewhere.
  for (const { id, where } of sheetTermRefs(menu)) {
    if (exists(id, where) && !taughtIn.has(id)) {
      errors.push(`"${terms.get(id)!.zh}" (${id}, ${where}) isn't taught in any lesson`)
    }
  }
  const prices = new Set(
    menu.sections.flatMap((s) => s.rows.flatMap((r) => (r.price ? [r.price] : []))),
  )
  for (const price of prices) {
    const taught = menu.terms.some(
      (t) => t.kind === 'number' && t.value === price && taughtIn.has(t.id),
    )
    if (!taught) {
      errors.push(`Price ${price} has no number term taught in any lesson`)
    }
  }

  for (const [sectionIndex, section] of menu.sections.entries()) {
    section.rows.forEach((row, i) => {
      if (row.orderUnit) {
        exists(row.orderUnit, `section ${sectionIndex + 1} row ${i + 1} orderUnit`)
      }
    })
  }

  for (const term of menu.terms) {
    // No orphans: every term is taught, so removing one from a lesson is an error.
    if (!taughtIn.has(term.id)) {
      errors.push(`Term "${term.zh}" (${term.id}) isn't taught in any lesson`)
    }

    // The pinyin spells out what's spoken, one syllable per character.
    const spoken = term.audio ?? term.zh
    const syllables = syllableCount(term.pinyin)
    if (syllables !== hanCount(spoken)) {
      errors.push(
        `Term "${term.id}": pinyin "${term.pinyin}" has ${syllables} syllables, but "${spoken}" has ${hanCount(spoken)} characters`,
      )
    }

    if (term.parts) {
      const parts = term.parts.filter((id) => exists(id, `term "${term.id}" parts`))
      if (parts.length === term.parts.length) {
        const joined = parts.map((id) => terms.get(id)!.zh).join('')
        if (joined !== term.zh) {
          errors.push(`Term "${term.id}": parts join to "${joined}", not "${term.zh}"`)
        }
      }
      const termLesson = taughtIn.get(term.id)
      for (const id of parts) {
        const partLesson = taughtIn.get(id)
        if (
          termLesson !== undefined &&
          (partLesson === undefined || partLesson > termLesson)
        ) {
          errors.push(`Term "${term.id}" uses part "${id}" before it's taught`)
        }
      }
    }
  }

  return errors
}
