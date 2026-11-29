import type { IMenu, IMenuRow, IMenuTerm } from '../../types/menus'
import { findTerm } from './menu-audio'

export interface IMenuRowInfo {
  // Stable key: `${sectionIndex}-${rowIndex}`
  key: string
  row: IMenuRow
  dish: IMenuTerm
  size?: IMenuTerm
  // As printed: 酸辣湯(大)
  name: string
}

export const rowName = (menu: IMenu, row: IMenuRow): string => {
  const dish = findTerm(menu, row.term)
  return row.size ? `${dish.zh}(${findTerm(menu, row.size).zh})` : dish.zh
}

// Every dish row on the sheet, top to bottom.
export const menuRows = (menu: IMenu): IMenuRowInfo[] =>
  menu.sections.flatMap((section, s) =>
    section.rows.map((row, r) => ({
      key: `${s}-${r}`,
      row,
      dish: findTerm(menu, row.term),
      size: row.size ? findTerm(menu, row.size) : undefined,
      name: rowName(menu, row),
    })),
  )

// How a price reads as an answer: $85
export const priceLabel = (price: number): string => `$${price}`

// A price cell's answer names its row, so a hunt for one dish's price isn't
// answered by another row that happens to cost the same: 胡椒豬肚湯 $75
export const rowPriceAnswer = (menu: IMenu, row: IMenuRow): string =>
  `${rowName(menu, row)} ${priceLabel(row.price ?? 0)}`
