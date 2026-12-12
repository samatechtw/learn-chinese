import { computed, onMounted, onUnmounted, ref, shallowRef } from 'vue'
import type { KeyType } from '@frontend/types'
import { zhuyinSymbols } from '@learn-chinese/util/zhuyin'
import {
  loadZhuyinDictionary,
  splitChoice,
  type Candidate,
  type Choice,
  type ZhuyinDictionary,
} from '@learn-chinese/util/zhuyin/dictionary'

export function useZhuyinComposer() {
  const dictionary = shallowRef<ZhuyinDictionary>()
  const failed = ref(false)
  const field = ref<HTMLTextAreaElement>()
  const composing = ref(false)
  const input = ref('')
  const choices = ref<Choice[]>([])
  const position = ref(0)
  const groups = computed(
    () => dictionary.value?.suggest(input.value, choices.value) ?? [],
  )
  const active = computed(
    () => groups.value.find((g) => position.value <= g.end) ?? groups.value.at(-1),
  )

  async function load() {
    failed.value = false
    try {
      dictionary.value = await loadZhuyinDictionary()
      if (/\p{Unified_Ideograph}/u.test(input.value))
        replace(0, input.value.length, input.value)
    } catch {
      failed.value = true
    }
  }
  onMounted(load)

  function replace(start: number, end: number, text: string, selections: Choice[] = []) {
    const before = input.value.slice(0, start)
    const after = input.value.slice(end)
    const paste = /\p{Unified_Ideograph}/u.test(text)
      ? dictionary.value?.convert(text)
      : undefined
    const added = paste?.choices ?? selections
    let reading = paste?.reading ?? text
    const gap =
      !!paste && /[ㄅ-ㄩˊˇˋ˙]$/.test(before) && /^[ㄅ-ㄩ˙]/.test(reading) ? ' ' : ''
    if (paste && /[ㄅ-ㄩˊˇˋ˙]$/.test(reading) && /^[ㄅ-ㄩ˙]/.test(after)) reading += ' '
    const value = gap + reading
    const delta = value.length - (end - start)
    // Editing part of a pasted word should keep the untouched characters.
    const retained = choices.value.flatMap((c) => {
      const stop = c.start + c.reading.length
      return (start > c.start && start < stop) || (end > c.start && end < stop)
        ? splitChoice(c)
        : [c]
    })
    choices.value = [
      ...retained.filter((c) => c.start + c.reading.length <= start),
      ...added.map((c) => ({ ...c, start: start + gap.length + c.start })),
      ...retained
        .filter((c) => c.start >= end)
        .map((c) => ({ ...c, start: c.start + delta })),
    ]
    input.value = before + value + after
    position.value = start + value.length
    if (field.value) {
      field.value.value = input.value
      field.value.setSelectionRange(position.value, position.value)
    }
  }

  function inspect(end: number) {
    position.value = end
    field.value?.setSelectionRange(end, end)
  }

  function followCaret() {
    position.value = field.value?.selectionEnd ?? input.value.length
  }

  function pasteText(event: ClipboardEvent) {
    const text = event.clipboardData?.getData('text/plain')
    const el = field.value
    if (!text || !el || document.querySelector('.modal-outer')) return
    const inField = event.target === el
    if (!inField && (otherEditor(event.target) || !/\p{Unified_Ideograph}/u.test(text)))
      return
    event.preventDefault()
    replace(
      inField ? el.selectionStart : 0,
      inField ? el.selectionEnd : input.value.length,
      text.replace(/\r\n?/g, '\n'),
    )
  }

  onMounted(() => document.addEventListener('paste', pasteText))
  onUnmounted(() => document.removeEventListener('paste', pasteText))

  function otherEditor(target: EventTarget | null | undefined) {
    return (
      target instanceof HTMLElement &&
      target !== field.value &&
      target.closest(
        'input:not([type="checkbox"]):not([type="button"]), textarea, select, [contenteditable], [role="dialog"]',
      )
    )
  }

  function syncField() {
    const el = field.value!
    const value = el.value
    if (value === input.value) return
    const caret = el.selectionEnd ?? value.length
    // Autocorrect and IMEs can replace text on both sides of the caret.
    let end = input.value.length
    let stop = value.length
    while (stop > caret && end && input.value[end - 1] === value[stop - 1]) {
      end--
      stop--
    }
    let start = 0
    while (start < Math.min(end, caret) && value[start] === input.value[start]) start++
    replace(start, end, value.slice(start, stop))
  }

  function atChoiceEnd() {
    const el = field.value
    return (
      el &&
      el.selectionStart === el.selectionEnd &&
      active.value?.choice &&
      el.selectionEnd === active.value.end
    )
  }

  function beforeInput(event: InputEvent) {
    if (
      event.inputType === 'deleteContentBackward' &&
      !event.isComposing &&
      atChoiceEnd()
    ) {
      event.preventDefault()
      reopen()
    }
  }

  function endComposition() {
    composing.value = false
    syncField()
  }

  function onInput(event: Event) {
    if (!(event as InputEvent).isComposing) syncField()
  }

  function choose(entry: Candidate) {
    const group = active.value
    if (group) {
      const typed = group.choice?.typed ?? input.value.slice(group.start, group.end)
      replace(group.start, group.end, entry.reading, [{ ...entry, start: 0, typed }])
    }
  }

  function reopen() {
    const group = active.value
    if (!group?.choice) return
    replace(group.start, group.end, group.choice.typed ?? group.choice.reading)
    field.value?.focus({ preventScroll: true })
  }

  function selectKey(key: KeyType | ' ', event?: KeyboardEvent) {
    if (event?.ctrlKey || event?.metaKey || event?.altKey || event?.isComposing) return
    const target = event?.target
    // An open dictionary owns the keyboard: Escape closes it instead of clearing.
    if (otherEditor(target) || document.querySelector('.modal-outer')) return
    if (
      key === ' ' &&
      target instanceof HTMLElement &&
      target.closest('button, a, input')
    )
      return

    const end = field.value?.selectionEnd ?? input.value.length
    const start = field.value?.selectionStart ?? end
    if (key === 'Escape') replace(0, input.value.length, '')
    else if (key === 'Backspace') {
      if (atChoiceEnd()) reopen()
      else {
        const previous = input.value.slice(0, start).match(/[\s\S]$/u)?.[0] ?? ''
        replace(start === end ? start - previous.length : start, end, '')
      }
    } else if (key === ' ') {
      if (start && input.value[start - 1] !== ' ') replace(start, end, ' ')
    } else {
      const symbol = zhuyinSymbols[key]?.s
      if (!symbol) return
      const before = input.value.slice(0, start)
      const last = before.match(/˙?[ㄅ-ㄩ]+[ˊˇˋ˙]?$/)?.[0]
      if (/[ˊˇˋ˙]/.test(symbol) && start === end && last) {
        // Change the tone in place, including a neutral dot written before the syllable.
        replace(start - last.length, end, last.replace(/[ˊˇˋ˙]/g, '') + symbol)
      } else {
        const boundary =
          /[ㄅ-ㄩ][ˊˇˋ˙]$/.test(before) ||
          choices.value.some((c) => c.start + c.reading.length === start)
        replace(start, end, (boundary ? ' ' : '') + symbol)
      }
    }
    if (event && target !== field.value) field.value?.focus({ preventScroll: true })
    event?.preventDefault()
  }

  function splitWord() {
    const group = active.value
    if (!group?.match) return
    const parts = splitChoice({ ...group.match, start: 0 })
    replace(group.start, group.end, group.match.reading, parts)
    inspect(group.start + parts[0].reading.length)
  }
  return {
    field,
    input,
    composing,
    groups,
    active,
    dictionary,
    failed,
    load,
    tryExample: (text: string) => replace(0, input.value.length, text),
    inspect,
    splitWord,
    followCaret,
    beforeInput,
    onInput,
    endComposition,
    selectKey,
    choose,
    reopen,
  }
}
