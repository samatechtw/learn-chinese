import type { IMoeDictEntry } from '@frontend/types'

const cache = new Map<string, IMoeDictEntry>()

// moedict.tw marks up its text with link and ruby control characters.
export function cleanMoeText(text?: string): string {
  return text ? text.replace(/[`~￹￺￻]/g, '') : ''
}

export async function fetchMoeEntry(word: string): Promise<IMoeDictEntry> {
  const cached = cache.get(word)
  if (cached) return cached
  const res = await fetch(`https://www.moedict.tw/a/${encodeURIComponent(word)}.json`)
  if (!res.ok) throw new Error('No entry found for that word.')
  const entry = (await res.json()) as IMoeDictEntry
  cache.set(word, entry)
  return entry
}
