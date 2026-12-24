import { readFileSync } from 'node:fs'
import { expect, test, vi } from 'vitest'
import { ref } from 'vue'
import { filterWords, importWords } from './word-lists'
import { useWordMeanings, wordMeaning } from './word-meanings'

test('looks up complete phrases by reading without changing saved definitions', async () => {
  const fetch = vi.fn((path: string) =>
    Promise.resolve(
      new Response(
        readFileSync(new URL('../../../frontend/public' + path, import.meta.url)),
      ),
    ),
  )
  vi.stubGlobal('fetch', fetch)
  try {
    const { added } = await importWords(
      '一點點\n多少錢？\n不知道\n我聽不懂茶\n對不起,,my translation',
      [],
    )
    const words = ref(added)
    useWordMeanings(words)
    await vi.waitFor(() => expect(wordMeaning(added[0])).toBe('a little bit'))
    expect(added.slice(1).map(wordMeaning)).toEqual([
      'how much does it cost',
      "Don't know",
      '',
      'my translation',
    ])
    expect(filterWords(added, 'little')).toEqual([added[0]])
    expect(added[0].meaning).toBe('')
    expect(wordMeaning({ ...added[0], reading: 'ㄧ ㄉㄧㄢ ㄉㄧㄢ' })).toBe('')
    expect(fetch.mock.calls.map(([path]) => path)).toEqual([
      '/zhuyin/mcbopomofo-3.1.1.gz',
      '/zhuyin/meanings.gz',
    ])
  } finally {
    vi.unstubAllGlobals()
  }
})
