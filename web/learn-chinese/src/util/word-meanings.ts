import { computed, type Ref, shallowRef, watch } from 'vue'
import type { Word } from './word-lists'
import { fetchDictionary } from './zhuyin/fetch-dictionary'

const meanings = shallowRef<Record<string, string>>()
let pending: Promise<void> | undefined

/** Load once on demand, without blocking list display or practice. */
export function useWordMeanings(words: Ref<Word[]>) {
  const ready = computed(() => !!meanings.value)
  watch(
    () => !ready.value && words.value.find((item) => !item.meaning),
    (needed) => {
      if (!needed) return
      pending ??= fetchDictionary('meanings.gz')
        .then((data) => {
          meanings.value = JSON.parse(data)
        })
        .catch(() => {
          // Keep user definitions available and retry on the next list.
          pending = undefined
        })
    },
    { immediate: true },
  )
  return ready
}

/** Keep suggestions separate from saved text so edits never leave a stale definition. */
export function wordMeaning({ word, reading, meaning }: Word) {
  if (meaning) return meaning
  const key = word.replace(/[。！？.!?]+$/, '') + ' ' + reading
  return meanings.value?.[key] ?? ''
}
