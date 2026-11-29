import type { IMenu, IMenuRow, IMenuTerm } from '../../types/menus'

// What a term sounds like. Also loaded by tools/scripts/tts/dump-phrases.mjs under
// plain tsx, so this file may only use `import type` with relative paths.

// Quantity words for spoken orders: 兩 for 2 before a measure word, never 二.
export const QTY_WORDS: Record<number, string> = { 1: '一', 2: '兩', 3: '三' }

export const termAudio = (term: IMenuTerm): string => term.audio ?? term.zh

export const findTerm = (menu: IMenu, id: string): IMenuTerm => {
  const term = menu.terms.find((t) => t.id === id)
  if (!term) {
    throw new Error(`Unknown menu term: ${id}`)
  }
  return term
}

// The measure word spoken when ordering this row (碗, 份…), if it has one.
export const orderUnitTerm = (menu: IMenu, row: IMenuRow): IMenuTerm | undefined => {
  const id = row.orderUnit ?? row.unit
  return id ? findTerm(menu, id) : undefined
}

// Rows without a measure word (小菜一律) can't be ordered as `${qty}${unit}${dish}`.
export const isOrderable = (menu: IMenu, row: IMenuRow): boolean =>
  !!orderUnitTerm(menu, row)

// One spoken order line as separately cacheable clips: ['兩碗', '酸辣湯麵'].
export const orderLineFragments = (menu: IMenu, row: IMenuRow, qty: number): string[] => {
  const unit = orderUnitTerm(menu, row)
  const qtyWord = QTY_WORDS[qty]
  if (!unit || !qtyWord) {
    throw new Error(`Can't order ${qty} of ${row.term}`)
  }
  return [`${qtyWord}${unit.zh}`, row.orderAs ?? termAudio(findTerm(menu, row.term))]
}

// The same line as it's written, with dish names as printed: 一碗醡醬麵.
export const orderLineText = (menu: IMenu, row: IMenuRow, qty: number): string => {
  const [measure] = orderLineFragments(menu, row, qty)
  return `${measure}${row.orderAs ?? findTerm(menu, row.term).zh}`
}

// TTS text without inline pronunciation markup (單價[:ㄐㄧㄚ4] → 單價), for display
export const stripAudioMarkup = (text: string): string => text.replace(/\[:[^\]]*\]/g, '')

const allRows = (menu: IMenu): IMenuRow[] => menu.sections.flatMap((s) => s.rows)

// Every text the menu module can play: each term, plus the fragments orders are
// built from. The TTS warm script caches exactly this list.
export const menuAudioTexts = (menu: IMenu): string[] => {
  const texts = new Set<string>()
  for (const term of menu.terms) {
    texts.add(termAudio(term))
  }
  for (const row of allRows(menu)) {
    if (!isOrderable(menu, row)) {
      continue
    }
    for (const qty of Object.keys(QTY_WORDS).map(Number)) {
      for (const fragment of orderLineFragments(menu, row, qty)) {
        texts.add(fragment)
      }
    }
  }
  return [...texts]
}
