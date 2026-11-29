import { shuffleArray as shuffle } from '@frontend/util/misc'
import {
  IMenu,
  IMenuLesson,
  IMenuOrderLine,
  IMenuProgress,
  IMenuQuestion,
  IMenuTerm,
  MenuReading,
  MenuSkill,
} from '@learn-chinese/types'
import {
  findTerm,
  isOrderable,
  orderLineFragments,
  orderLineText,
  QTY_WORDS,
  termAudio,
} from './menu-audio'
import { showReading } from './menu-reading'
import { IMenuRowInfo, menuRows, priceLabel, rowPriceAnswer } from './menu-rows'

// Questions per lesson run, so a session stays short
export const RUN_CAP = 20
export const CAPSTONE_ORDERS = 5
export const CAPSTONE_HUNTS = 5
export const CAPSTONE_PASS = 0.8

export interface IMenuPair {
  term: IMenuTerm
  skill: MenuSkill
}

// The skills a term must be mastered in, by kind
export const skillsFor = (term: IMenuTerm): MenuSkill[] => {
  if (term.bonus) return ['meaning', 'listen']
  switch (term.kind) {
    case 'field':
      return ['meaning', 'listen', 'pinyin']
    case 'part':
      return ['meaning', 'pinyin']
    case 'dish':
      return term.parts?.length
        ? ['meaning', 'listen', 'recall', 'build']
        : ['meaning', 'listen', 'recall']
    case 'unit':
    case 'detail':
      return ['meaning', 'listen']
    case 'number':
      return ['listen', 'pinyin']
  }
}

export const lessonTerms = (menu: IMenu, lesson: IMenuLesson): IMenuTerm[] =>
  lesson.terms.map((id) => findTerm(menu, id))

export const lessonPairs = (menu: IMenu, lesson: IMenuLesson): IMenuPair[] =>
  lessonTerms(menu, lesson).flatMap((term) =>
    skillsFor(term).map((skill) => ({ term, skill })),
  )

export const isMastered = (progress: IMenuProgress, pair: IMenuPair): boolean =>
  (progress[pair.term.id]?.[pair.skill]?.correct ?? 0) > 0

export interface IMenuLessonStatus {
  mastered: number
  total: number
  started: boolean
  done: boolean
}

export const lessonStatus = (
  menu: IMenu,
  lesson: IMenuLesson,
  progress: IMenuProgress,
  capstonePassed: boolean,
): IMenuLessonStatus => {
  if (lesson.capstone) {
    return {
      mastered: capstonePassed ? 1 : 0,
      total: 1,
      started: capstonePassed,
      done: capstonePassed,
    }
  }
  const pairs = lessonPairs(menu, lesson)
  const mastered = pairs.filter((pair) => isMastered(progress, pair)).length
  const started = pairs.some((pair) => !!progress[pair.term.id]?.[pair.skill])
  return { mastered, total: pairs.length, started, done: mastered === pairs.length }
}

// Distractors

// How many characters two strings share (with multiplicity)
const sharedChars = (a: string, b: string): number => {
  const pool = Array.from(b)
  let count = 0
  for (const char of a) {
    const i = pool.indexOf(char)
    if (i >= 0) {
      count += 1
      pool.splice(i, 1)
    }
  }
  return count
}

// Wrong answers taken from terms like this one: the same kind first, ranked by shared
// characters, so 牛肉湯麵 gets 牛肉湯餃 / 牛肉湯 / 紅燒牛肉麵 rather than random dishes.
// Skips terms whose prompt matches (p110 and p110-short both read "110") and
// duplicate answers. Keeps the most confusable one and picks the rest from the next
// few, so a re-queued question gets fresh options.
const confusable = (
  menu: IMenu,
  term: IMenuTerm,
  answerOf: (t: IMenuTerm) => string,
  promptOf: (t: IMenuTerm) => string,
  count = 3,
): string[] => {
  const seen = new Set([answerOf(term)])
  const prompt = promptOf(term)
  const rank = (t: IMenuTerm) =>
    (t.kind === term.kind ? 100 : 0) + sharedChars(t.zh, term.zh)
  const ranked = shuffle(menu.terms)
    .filter((t) => t.id !== term.id && promptOf(t) !== prompt)
    .sort((a, b) => rank(b) - rank(a))
  const candidates: string[] = []
  for (const t of ranked) {
    const value = answerOf(t)
    if (!seen.has(value)) {
      seen.add(value)
      candidates.push(value)
    }
    if (candidates.length >= count + 3) break
  }
  const [first, ...rest] = candidates
  return [first, ...shuffle(rest)].filter(Boolean).slice(0, count)
}

const TONES = ['āēīōūǖ', 'áéíóúǘ', 'ǎěǐǒǔǚ', 'àèìòùǜ']
// 一 and 不 change tone in speech (yí fèn), so a variant would sound right
const SANDHI = new Set(['yī', 'bù'])

// The same pinyin with one syllable's tone changed: 豬肚 zhū dǔ → zhū dù
const toneVariants = (pinyin: string): string[] => {
  const syllables = pinyin.split(' ')
  const variants: string[] = []
  syllables.forEach((syllable, i) => {
    if (SANDHI.has(syllable)) return
    for (const char of syllable) {
      const tone = TONES.findIndex((set) => set.includes(char))
      if (tone < 0) continue
      const vowel = TONES[tone].indexOf(char)
      TONES.forEach((set, t) => {
        if (t === tone) return
        const variant = [...syllables]
        variant[i] = syllable.replace(char, set[vowel])
        variants.push(variant.join(' '))
      })
      return
    }
  })
  return variants
}

// Phone-number-like answers get swapped digits instead: 2928-7807 → 2928-7087
const digitVariants = (answer: string, count: number): string[] => {
  const digits = Array.from(answer)
  const positions = Array.from(digits.keys()).filter(
    (i) =>
      /\d/.test(digits[i]) &&
      /\d/.test(digits[i + 1] ?? '') &&
      digits[i] !== digits[i + 1],
  )
  return shuffle(positions)
    .slice(0, count)
    .map((i) => {
      const swapped = [...digits]
      ;[swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]]
      return swapped.join('')
    })
}

// Questions

let questionSeq = 0
const nextId = (prefix: string) => {
  questionSeq += 1
  return `${prefix}-${questionSeq}`
}

const withOptions = (answer: string, distractors: string[]) =>
  shuffle([...new Set([answer, ...distractors])].slice(0, 4))

// `reading` is how the pinyin question shows pronunciations: pinyin or 注音
export const buildPairQuestion = (
  menu: IMenu,
  term: IMenuTerm,
  skill: MenuSkill,
  reading: MenuReading = 'pinyin',
): IMenuQuestion => {
  const base = {
    id: nextId(`${skill}-${term.id}`),
    phraseId: term.id,
    termId: term.id,
    skill,
  }
  const audioText = termAudio(term)
  const isNumber = term.kind === 'number'
  const zh = (t: IMenuTerm) => t.zh
  const en = (t: IMenuTerm) => t.en

  switch (skill) {
    case 'meaning':
      return {
        ...base,
        type: 'TranslatePhrase',
        label: 'What does it mean?',
        displayText: term.zh,
        audioText,
        correctAnswer: term.en,
        options: withOptions(term.en, confusable(menu, term, en, zh)),
      }
    case 'recall':
      return {
        ...base,
        type: 'TranslatePhrase',
        label: 'Which one is it?',
        displayText: term.en,
        correctAnswer: term.zh,
        options: withOptions(term.zh, confusable(menu, term, zh, en)),
        optionsZh: true,
      }
    case 'pinyin': {
      // Numbers are printed as digits, so their prompt is the digits.
      // One distractor changes a tone (zhū dù for zhū dǔ); the rest are look-alikes.
      const prompt = isNumber ? en : zh
      const say = (pinyin: string) => showReading(pinyin, reading)
      const tones = shuffle(toneVariants(term.pinyin)).map(say)
      const others = confusable(menu, term, (t) => say(t.pinyin), prompt)
      return {
        ...base,
        type: 'PinyinSelect',
        label: 'How do you say it?',
        displayText: prompt(term),
        correctAnswer: say(term.pinyin),
        options: withOptions(say(term.pinyin), [
          ...tones.slice(0, 1),
          ...others,
          ...tones.slice(1),
        ]),
      }
    }
    case 'listen': {
      // Hear it, pick what's printed: digits for numbers, characters otherwise
      const answer = isNumber ? en : zh
      const distractors = /^\d{4}-\d{4}$/.test(term.en)
        ? digitVariants(term.en, 3)
        : confusable(menu, term, answer, termAudio)
      return {
        ...base,
        type: 'ListenSelect',
        label: 'What do you hear?',
        audioText,
        autoPlay: true,
        skippable: true,
        correctAnswer: answer(term),
        options: withOptions(answer(term), distractors),
      }
    }
    case 'build': {
      const parts = (term.parts ?? []).map((id) => findTerm(menu, id).zh)
      // Decoys: other parts that share characters, but not ones inside this name
      // (湯 + 麵 would also spell 牛肉湯麵)
      const decoys = shuffle(menu.terms)
        .filter(
          (t) => t.kind === 'part' && !parts.includes(t.zh) && !term.zh.includes(t.zh),
        )
        .sort((a, b) => sharedChars(b.zh, term.zh) - sharedChars(a.zh, term.zh))
        .slice(0, 3)
        .map((t) => t.zh)
      return {
        ...base,
        type: 'OrderCharacters',
        label: 'Build the name',
        displayText: term.en,
        correctAnswer: term.zh,
        wordBank: shuffle([...parts, ...decoys]),
      }
    }
  }
}

// A re-queued miss comes back with fresh options
export const rebuildQuestion = (
  menu: IMenu,
  question: IMenuQuestion,
  reading: MenuReading = 'pinyin',
): IMenuQuestion => {
  if (!question.termId || !question.skill) return question
  return {
    ...buildPairQuestion(menu, findTerm(menu, question.termId), question.skill, reading),
    review: question.review,
  }
}

// Menu hunts: find something on the sheet and tap it

const sizeWord = (row: IMenuRowInfo) =>
  row.size ? ` (${row.size.en.split(',')[0]})` : ''

const rowReveal = (row: IMenuRowInfo, english?: string) => ({
  id: row.key,
  chinese: row.name,
  pinyin: row.size ? `${row.dish.pinyin} (${row.size.pinyin})` : row.dish.pinyin,
  english: english ?? `${row.dish.en}${sizeWord(row)}`,
  audio: row.row.orderAs ?? termAudio(row.dish),
})

const huntPriceOf = (menu: IMenu, row: IMenuRowInfo): IMenuQuestion => ({
  id: nextId(`hunt-price-${row.key}`),
  type: 'MenuHunt',
  phraseId: row.dish.id,
  label: 'Menu hunt: tap the price',
  displayText: `${row.name} 多少錢？`,
  correctAnswer: rowPriceAnswer(menu, row.row),
  reveal: rowReveal(
    row,
    `${row.dish.en}${sizeWord(row)}: ${priceLabel(row.row.price ?? 0)}`,
  ),
})

const huntDishAt = (row: IMenuRowInfo): IMenuQuestion => ({
  id: nextId(`hunt-dish-${row.key}`),
  type: 'MenuHunt',
  phraseId: row.dish.id,
  label: 'Menu hunt: tap the dish',
  displayText: `Which dish costs ${priceLabel(row.row.price ?? 0)}?`,
  correctAnswer: row.name,
  reveal: rowReveal(
    row,
    `${row.dish.en}${sizeWord(row)}: ${priceLabel(row.row.price ?? 0)}`,
  ),
})

const huntFindDish = (row: IMenuRowInfo): IMenuQuestion => ({
  id: nextId(`hunt-find-${row.key}`),
  type: 'MenuHunt',
  phraseId: row.dish.id,
  label: 'Menu hunt: tap the dish',
  displayText: `Find: ${row.dish.en}${sizeWord(row)}`,
  correctAnswer: row.name,
  reveal: rowReveal(row),
})

const FIELD_HUNTS: { term: string; prompt: string }[] = [
  { term: 'zhuohao', prompt: 'Where do you write your table number?' },
  { term: 'shuliang', prompt: 'Which column do you write your order in?' },
  { term: 'danjia', prompt: 'Which column shows the price of one order?' },
  { term: 'xiaoji', prompt: 'Which column is the subtotal?' },
  { term: 'zongji', prompt: 'Where does the total go?' },
  { term: 'waisong-zhuanxian', prompt: 'Where is the delivery hotline?' },
]

const huntField = (
  menu: IMenu,
  hunt: { term: string; prompt: string },
): IMenuQuestion => {
  const term = findTerm(menu, hunt.term)
  return {
    id: nextId(`hunt-field-${term.id}`),
    type: 'MenuHunt',
    phraseId: term.id,
    termId: term.id,
    label: 'Menu hunt: tap it on the sheet',
    displayText: hunt.prompt,
    correctAnswer: term.zh,
  }
}

type HuntKind = 'price' | 'dish' | 'find' | 'field'

// Picks a row (or field) that `used` doesn't hold yet and records it, so the hunts
// in one run don't ask about the same thing twice. Falls back to any candidate
// once they're all used.
const pickUnused = <T>(candidates: T[], keyOf: (c: T) => string, used: Set<string>) => {
  const fresh = candidates.filter((c) => !used.has(keyOf(c)))
  const picked = shuffle(fresh.length ? fresh : candidates)[0]
  if (picked !== undefined) used.add(keyOf(picked))
  return picked
}

const buildHunt = (
  menu: IMenu,
  kind: HuntKind,
  rows: IMenuRowInfo[],
  used: Set<string>,
): IMenuQuestion => {
  const rowKey = (r: IMenuRowInfo) => r.key
  const priced = rows.filter((r) => r.row.price !== undefined)
  if (kind === 'field') {
    return huntField(
      menu,
      pickUnused(FIELD_HUNTS, (h) => h.term, used),
    )
  }
  if (kind === 'dish') {
    // Only prices printed once on the whole sheet have a single right answer
    const all = menuRows(menu)
    const unique = priced.filter(
      (r) => all.filter((o) => o.row.price === r.row.price).length === 1,
    )
    if (unique.some((r) => !used.has(r.key))) {
      return huntDishAt(pickUnused(unique, rowKey, used))
    }
  }
  if (kind === 'find') {
    return huntFindDish(pickUnused(rows, rowKey, used))
  }
  return huntPriceOf(menu, pickUnused(priced, rowKey, used))
}

// Take the order: hear it, mark the quantities, total it

const qtyPinyin = (menu: IMenu, qty: number) =>
  menu.terms.find((t) => t.kind === 'number' && t.zh === QTY_WORDS[qty])?.pinyin ?? ''

// The canonical answer for an order, also built from what the learner marks:
// 酸辣湯麵 ×2、三鮮水餃 ×1 → $245
export const formatOrderAnswer = (
  menu: IMenu,
  quantities: Record<string, number>,
  total: number | null,
): string => {
  const lines = menuRows(menu)
    .filter((r) => (quantities[r.key] ?? 0) > 0)
    .map((r) => `${r.name} ×${quantities[r.key]}`)
  return `${lines.join('、') || '—'} → ${total === null ? '?' : priceLabel(total)}`
}

// Near misses: a line left out, or one quantity off by one
const totalOptions = (total: number, lines: { price: number; qty: number }[]) => {
  const misses = new Set<number>()
  for (const line of lines) {
    misses.add(total - line.price * line.qty)
    misses.add(total + line.price)
    if (line.qty > 1) misses.add(total - line.price)
  }
  misses.add(total + 10)
  misses.add(total - 10)
  const wrong = shuffle([...misses].filter((t) => t > 0 && t !== total)).slice(0, 3)
  return shuffle([total, ...wrong])
}

export const buildOrder = (menu: IMenu): IMenuQuestion => {
  const rows = shuffle(menuRows(menu).filter((r) => isOrderable(menu, r.row)))
  const picked = rows.slice(0, 2 + Math.floor(Math.random() * 2))
  const lines: (IMenuOrderLine & { info: IMenuRowInfo })[] = picked.map((info) => ({
    rowKey: info.key,
    qty: 1 + Math.floor(Math.random() * 3),
    info,
  }))
  const priced = lines.map((l) => ({ price: l.info.row.price ?? 0, qty: l.qty }))
  const total = priced.reduce((sum, l) => sum + l.price * l.qty, 0)
  const text = lines.map((l) => orderLineText(menu, l.info.row, l.qty)).join('，')
  const quantities = Object.fromEntries(lines.map((l) => [l.rowKey, l.qty]))
  const pinyin = lines
    .map((l) => {
      const unit = findTerm(menu, l.info.row.orderUnit ?? l.info.row.unit ?? '')
      const dish =
        l.info.row.orderAs && l.info.size
          ? `${l.info.size.pinyin} de ${l.info.dish.pinyin}`
          : l.info.dish.pinyin
      return `${qtyPinyin(menu, l.qty)} ${unit.pinyin} ${dish}`
    })
    .join(', ')
  const english = lines
    .map((l) => `${l.qty} × ${l.info.dish.en}${sizeWord(l.info)}`)
    .join(', ')
  const audio = lines.flatMap((l) => orderLineFragments(menu, l.info.row, l.qty))

  return {
    id: nextId('order'),
    type: 'MenuOrder',
    phraseId: 'order',
    label: 'Take the order',
    audioText: text,
    autoPlay: true,
    correctAnswer: formatOrderAnswer(menu, quantities, total),
    order: {
      lines: lines.map(({ rowKey, qty }) => ({ rowKey, qty })),
      total,
      audio,
      text,
      totalOptions: totalOptions(total, priced),
    },
    reveal: {
      id: 'order',
      chinese: text,
      pinyin,
      english: `${english} = ${priceLabel(total)}`,
      audio,
    },
  }
}

// Runs

// Earlier skills first: recognize, then hear and say, then recall and build
const skillStage: Record<MenuSkill, number> = {
  meaning: 0,
  listen: 1,
  pinyin: 1,
  recall: 2,
  build: 3,
}

const buildCapstone = (menu: IMenu): IMenuQuestion[] => {
  const rows = menuRows(menu)
  const huntKinds: HuntKind[] = shuffle(['field', 'price', 'dish', 'find', 'price'])
  const used = new Set<string>()
  const hunts = huntKinds
    .slice(0, CAPSTONE_HUNTS)
    .map((kind) => buildHunt(menu, kind, rows, used))
  const orders = Array.from({ length: CAPSTONE_ORDERS }, () => buildOrder(menu))
  return hunts.flatMap((hunt, i) => [hunt, orders[i]]).filter(Boolean)
}

// One lesson run: up to RUN_CAP questions from the pairs not yet mastered (new terms
// first, in lesson order, then the most missed), plus a few review pairs from earlier
// lessons and the lesson's menu hunts. Once everything is mastered, a run is random
// practice over the whole lesson.
export const buildMenuRun = (
  menu: IMenu,
  lesson: IMenuLesson,
  progress: IMenuProgress,
  reading: MenuReading = 'pinyin',
): IMenuQuestion[] => {
  if (lesson.capstone) {
    return buildCapstone(menu)
  }
  const huntCount = lesson.hunts ?? 0
  const reviewCount = lesson.review?.length ? 2 : 0
  const pairCap = RUN_CAP - huntCount - reviewCount

  const pairs = lessonPairs(menu, lesson)
  const open = pairs.filter((pair) => !isMastered(progress, pair))
  const stats = (pair: IMenuPair) => progress[pair.term.id]?.[pair.skill]
  const picked = open.length
    ? [
        ...open.filter((pair) => !stats(pair)),
        ...open
          .filter((pair) => !!stats(pair))
          .sort((a, b) => (stats(b)?.missed ?? 0) - (stats(a)?.missed ?? 0)),
      ].slice(0, pairCap)
    : shuffle(pairs).slice(0, pairCap)

  const byStage = [0, 1, 2, 3].flatMap((stage) =>
    shuffle(picked.filter((pair) => skillStage[pair.skill] === stage)),
  )
  const questions = byStage.map((pair) =>
    buildPairQuestion(menu, pair.term, pair.skill, reading),
  )

  // Review pairs go somewhere in the middle
  const reviewPairs = shuffle(
    (lesson.review ?? []).flatMap((id) => {
      const term = findTerm(menu, id)
      return skillsFor(term).map((skill) => ({ term, skill }))
    }),
  ).slice(0, reviewCount)
  for (const pair of reviewPairs) {
    const at = 1 + Math.floor(Math.random() * Math.max(questions.length - 1, 1))
    questions.splice(at, 0, {
      ...buildPairQuestion(menu, pair.term, pair.skill, reading),
      review: true,
    })
  }

  // Hunts close the run, on this lesson's dishes (or the whole sheet)
  if (huntCount) {
    const dishes = new Set(lesson.terms)
    const allRows = menuRows(menu)
    const lessonRows = allRows.filter((r) => dishes.has(r.dish.id))
    const rows = lessonRows.length ? lessonRows : allRows
    const kinds: HuntKind[] = lessonRows.length ? ['price', 'find'] : ['price', 'dish']
    const used = new Set<string>()
    for (let i = 0; i < huntCount; i += 1) {
      questions.push(buildHunt(menu, kinds[i % kinds.length], rows, used))
    }
  }
  return questions
}

// The lesson terms a run tests that the learner hasn't seen a learn card for yet,
// in lesson order
export const unseenRunTerms = (
  menu: IMenu,
  lesson: IMenuLesson,
  questions: IMenuQuestion[],
  seen: Record<string, boolean>,
): IMenuTerm[] => {
  const tested = new Set(
    questions.filter((q) => q.skill && !q.review).map((q) => q.termId),
  )
  return lessonTerms(menu, lesson).filter((term) => tested.has(term.id) && !seen[term.id])
}
