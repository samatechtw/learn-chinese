<template>
  <div class="menu-sheet" :class="`mode-${mode}`" lang="zh-Hant">
    <div class="sheet-title" v-bind="target(term(menu.header.title[0]).zh)">
      <MenuSheetTerm
        v-for="id in menu.header.title"
        :key="id"
        v-bind="termBind(id, `title-${id}`)"
        @tap="explore(id, `title-${id}`)"
      />
    </div>
    <div class="sheet-phone" v-bind="target(term(menu.header.phoneLabel).zh)">
      <MenuSheetTerm
        v-bind="termBind(menu.header.phoneLabel, 'phone-label')"
        @tap="explore(menu.header.phoneLabel, 'phone-label')"
      />
      <span class="colon">：</span>
      <MenuSheetTerm
        v-bind="termBind(menu.header.phone, 'phone')"
        @tap="explore(menu.header.phone, 'phone')"
      />
    </div>
    <div class="sheet-meta">
      <div class="table-no" v-bind="target(term(menu.header.tableNo).zh)">
        <MenuSheetTerm
          v-bind="termBind(menu.header.tableNo, 'table-no')"
          @tap="explore(menu.header.tableNo, 'table-no')"
        />
        <span class="colon">：</span>
      </div>
      <div class="tagline" v-bind="target(term(menu.header.tagline).zh)">
        <MenuSheetTerm
          v-bind="termBind(menu.header.tagline, 'tagline')"
          @tap="explore(menu.header.tagline, 'tagline')"
        />
      </div>
    </div>

    <table class="sheet-table">
      <colgroup>
        <col class="c-name" />
        <col class="c-price" />
        <col class="c-qty" />
        <col class="c-sub" />
      </colgroup>
      <thead>
        <tr>
          <th
            v-for="(id, i) in menu.header.columns"
            :key="id"
            :class="`col-${i}`"
            v-bind="target(term(id).zh)"
          >
            <MenuSheetTerm
              v-bind="termBind(id, `col-${id}`)"
              @tap="explore(id, `col-${id}`)"
            />
          </th>
        </tr>
      </thead>
      <tbody v-for="(section, s) in menu.sections" :key="section.term">
        <tr class="section-row">
          <th colspan="4" class="section-bar" v-bind="target(term(section.term).zh)">
            <MenuSheetTerm
              v-bind="termBind(section.term, `section-${s}`)"
              @tap="explore(section.term, `section-${s}`)"
            />
          </th>
        </tr>
        <tr v-for="(row, r) in section.rows" :key="`${s}-${r}`">
          <td class="name" v-bind="target(rowName(menu, row))">
            <MenuSheetTerm
              v-bind="termBind(row.term, `${s}-${r}-name`)"
              @tap="explore(row.term, `${s}-${r}-name`)"
            />
            <MenuSheetTerm
              v-if="row.size"
              v-bind="termBind(row.size, `${s}-${r}-size`, `(${term(row.size).zh})`)"
              @tap="explore(row.size, `${s}-${r}-size`)"
            />
            <MenuSheetTerm
              v-if="row.suffix"
              class="suffix"
              v-bind="termBind(row.suffix, `${s}-${r}-suffix`)"
              @tap="explore(row.suffix, `${s}-${r}-suffix`)"
            />
            <MenuSheetTerm
              v-if="row.detail"
              class="detail"
              v-bind="
                termBind(row.detail, `${s}-${r}-detail`, `(${term(row.detail).zh})`)
              "
              @tap="explore(row.detail, `${s}-${r}-detail`)"
            />
          </td>
          <td
            class="price"
            v-bind="row.price === undefined ? {} : target(rowPriceAnswer(menu, row))"
          >
            <MenuSheetTerm
              v-if="row.price !== undefined && priceTerm(row.price)"
              v-bind="
                termBind(priceTerm(row.price)!.id, `${s}-${r}-price`, `${row.price}`)
              "
              @tap="explore(priceTerm(row.price)!.id, `${s}-${r}-price`)"
            />
          </td>
          <td class="qty">
            <button
              v-if="mode === 'order'"
              type="button"
              class="qty-btn"
              :aria-label="`${rowName(menu, row)}: quantity ${qty(`${s}-${r}`)}`"
              @click="cycle(`${s}-${r}`)"
            >
              <span class="pen">{{ qty(`${s}-${r}`) || '' }}</span>
              <span v-if="row.unit" class="unit-print">{{ term(row.unit).zh }}</span>
            </button>
            <MenuSheetTerm
              v-else-if="row.unit"
              v-bind="termBind(row.unit, `${s}-${r}-unit`)"
              @tap="explore(row.unit, `${s}-${r}-unit`)"
            />
          </td>
          <td class="sub">
            <span v-if="mode === 'order' && qty(`${s}-${r}`)" class="pen">
              {{ (row.price ?? 0) * qty(`${s}-${r}`) }}
            </span>
          </td>
        </tr>
        <tr
          v-for="n in section.blankRows ?? 0"
          :key="`blank-${s}-${n}`"
          class="blank-row"
        >
          <td v-for="c in 4" :key="c" />
        </tr>
      </tbody>
    </table>

    <div class="sheet-total">
      <span class="total-label" v-bind="target(term(menu.header.total).zh)">
        <MenuSheetTerm
          v-bind="termBind(menu.header.total, 'total')"
          @tap="explore(menu.header.total, 'total')"
        />
        <span>:$</span>
      </span>
      <span class="total-line"
        ><span v-if="total !== null && total !== undefined" class="pen">{{
          total
        }}</span></span
      >
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { IMenu, IMenuTerm } from '@learn-chinese/types'
import { findTerm, rowName, rowPriceAnswer } from '@learn-chinese/util/menus'
import MenuSheetTerm from './MenuSheetTerm.vue'

// The paper order sheet, as HTML. Modes:
// - explore: every printed item is a button (emits `explore`), with optional
//   pinyin / English annotations
// - select: menu-hunt questions; each cell is an answer target (emits `select`
//   with the cell's answer text: 酸辣湯(大), $85, 桌號…)
// - order: tap 數量 to write a quantity (cycles 0–3); 小計 fills in
const props = withDefaults(
  defineProps<{
    menu: IMenu
    mode?: 'explore' | 'select' | 'order'
    showPinyin?: boolean
    showEnglish?: boolean
    // Explore: the highlighted item
    activeKey?: string | null
    // Order: quantity by row key (`${section}-${row}`)
    quantities?: Record<string, number>
    // Order: written next to 總計 once known
    total?: number | null
  }>(),
  {
    mode: 'explore',
    activeKey: null,
    quantities: () => ({}),
    total: null,
  },
)

const emit = defineEmits<{
  (e: 'explore', term: IMenuTerm, key: string): void
  (e: 'select', answer: string): void
  (e: 'update:quantities', quantities: Record<string, number>): void
}>()

const MAX_QTY = 3

const exploring = computed(() => props.mode === 'explore')

const term = (id: string) => findTerm(props.menu, id)

const priceTerm = (price: number) =>
  props.menu.terms.find((t) => t.kind === 'number' && t.value === price)

const termBind = (id: string, key: string, text?: string) => {
  const t = term(id)
  return {
    term: t,
    text: text ?? (t.kind === 'number' ? t.zh : undefined),
    interactive: exploring.value,
    active: exploring.value && props.activeKey === key,
    showPinyin: exploring.value && props.showPinyin,
    // A number's English is its digits, which are already printed
    showEnglish: exploring.value && props.showEnglish && t.kind !== 'number',
  }
}

const explore = (id: string, key: string) => {
  emit('explore', term(id), key)
}

// Select mode: the cell itself is the answer target
const target = (answer: string) =>
  props.mode === 'select'
    ? {
        class: 'pick',
        role: 'button',
        tabindex: 0,
        onClick: () => emit('select', answer),
        onKeydown: (e: KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            emit('select', answer)
          }
        },
      }
    : {}

const qty = (key: string) => props.quantities[key] ?? 0

const cycle = (key: string) => {
  emit('update:quantities', {
    ...props.quantities,
    [key]: (qty(key) + 1) % (MAX_QTY + 1),
  })
}
</script>

<style lang="postcss" scoped>
@import '@theme/css/defines.postcss';

$ink: #151515;
$pen: #1d4ed8;

.menu-sheet {
  width: 100%;
  max-width: 560px;
  margin: 0 auto;
  padding: 18px 16px 16px;
  font-family: 'PingFang TC', 'Noto Sans TC', 'Microsoft JhengHei', sans-serif;
  font-size: 17px;
  line-height: 1.35;
  color: $ink;
  text-align: left;
  background: #fffef8;
  border-radius: 6px;
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.08),
    0 12px 30px rgba(0, 0, 0, 0.1);
}
.sheet-title {
  font-family: 'Noto Serif TC', 'Songti TC', 'PMingLiU', serif;
  font-size: 1.55em;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-align: center;
  padding-bottom: 4px;
  border-bottom: 2px solid $ink;
  width: fit-content;
  margin: 0 auto;
  display: flex;
  justify-content: center;
  align-items: flex-start;
}
.sheet-phone {
  width: fit-content;
  margin: 6px auto 0;
  font-size: 1.05em;
  letter-spacing: 0.12em;
  display: flex;
  align-items: flex-start;
}
.sheet-meta {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin: 14px 2px 6px;
  font-weight: 600;
}
.table-no,
.tagline {
  display: flex;
  align-items: flex-start;
}
.sheet-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  border: 2px solid $ink;
}
.c-price {
  width: 3.3em;
}
.c-qty {
  width: 3.5em;
}
.c-sub {
  width: 3.5em;
}
th,
td {
  border: 1.5px solid #2b2b2b;
  padding: 3px 5px;
  height: 2.05em;
  vertical-align: middle;
}
thead th {
  font-weight: 600;
  font-size: 1.05em;
  text-align: center;
  letter-spacing: 0.3em;
  &.col-0 {
    letter-spacing: 1.6em;
  }
}
.section-bar {
  background: $ink;
  color: white;
  text-align: center;
  font-weight: 700;
  letter-spacing: 2.2em;
  padding: 2px 0 2px 2.2em;
  height: auto;
}
.name {
  line-height: 1.25;
  :deep(.sheet-term) {
    align-items: flex-start;
  }
}
.name .detail {
  font-size: 0.62em;
  margin-left: 0.2em;
  vertical-align: middle;
}
.suffix {
  margin-left: 0.5em;
}
.price {
  text-align: right;
  font-variant-numeric: tabular-nums;
  :deep(.sheet-term) {
    align-items: flex-end;
  }
}
.qty {
  text-align: right;
  padding: 0;
  > :deep(.sheet-term) {
    padding-right: 5px;
    align-items: flex-end;
  }
}
.sub {
  text-align: right;
}
.blank-row td {
  height: 2.05em;
}
.sheet-total {
  display: flex;
  justify-content: center;
  align-items: flex-end;
  gap: 4px;
  margin-top: 12px;
  font-weight: 700;
  font-size: 1.1em;
}
.total-label {
  display: inline-flex;
  align-items: flex-start;
}
.total-line {
  min-width: 4.5em;
  border-bottom: 1.5px solid $ink;
  text-align: center;
}
.pen {
  font-family: 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive;
  color: $pen;
  font-size: 1.1em;
  font-weight: 700;
}

/* Select mode: whole cells are answer targets */
.mode-select .pick {
  cursor: pointer;
  border-radius: 3px;
  transition: background-color 0.12s ease;
  &:hover,
  &:focus-visible {
    background: var(--accent-soft);
    outline: none;
  }
  &.section-bar:hover,
  &.section-bar:focus-visible {
    background: var(--accent-ink);
  }
}

/* Order mode: 數量 cells are buttons */
.mode-order .qty {
  background: var(--accent-wash);
  transition: background-color 0.12s ease;
  &:hover {
    background: var(--accent-soft);
  }
}
.qty-btn {
  width: 100%;
  min-height: 2.05em;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 2px;
  padding: 0 5px;
  font: inherit;
  color: inherit;
  background: none;
  border: none;
  cursor: pointer;
}
.unit-print {
  margin-left: auto;
}

@media (max-width: 540px) {
  .menu-sheet {
    font-size: 15px;
    padding: 14px 8px 12px;
  }
  th,
  td {
    padding: 2px 3px;
  }
  thead th.col-0 {
    letter-spacing: 1em;
  }
}
</style>
