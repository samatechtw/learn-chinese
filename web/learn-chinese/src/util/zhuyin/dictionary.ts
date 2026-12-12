export interface Candidate {
  word: string
  reading: string
}

export interface Choice extends Candidate {
  start: number
  typed?: string
}

export function splitChoice({ word, reading, start }: Choice): Choice[] {
  const syllables = reading.split(' ')
  return [...word].map((character, i) => {
    const choice = { start, word: character, reading: syllables[i] }
    start += choice.reading.length + 1
    return choice
  })
}

export class ZhuyinDictionary {
  private candidates = new Map<string, Candidate[]>()
  private prefixes = new Map<string, Candidate[]>()
  private readings = new Map<string, string>()
  private maxWordLength = 0

  // McBopomofo entries are ordered by frequency.
  constructor(entries: string) {
    for (const line of entries.trim().split('\n')) {
      const [key, word] = line.split(' ')
      const reading = key.replace(/-/g, ' ').replace(/([ㄅ-ㄩ]+)˙/g, '˙$1')
      const candidate = { word, reading }
      const exact = this.candidates.get(reading)
      if (exact) exact.push(candidate)
      else this.candidates.set(reading, [candidate])

      if (!this.readings.has(word)) {
        this.readings.set(word, reading)
        this.maxWordLength = Math.max(this.maxWordLength, [...word].length)
      }
      if (key.includes('-')) continue
      for (let i = 1; i < key.length; i++) {
        const prefix = key.slice(0, i)
        const list = this.prefixes.get(prefix)
        if (list) list.push(candidate)
        else this.prefixes.set(prefix, [candidate])
      }
    }
    // A missing tone is a closer match than a longer syllable. Keep frequency order within each.
    for (const [prefix, candidates] of this.prefixes) {
      const needsTone = (entry: Candidate) =>
        entry.reading.replace(/[ˊˇˋ˙]/, '') === prefix
      this.prefixes.set(prefix, [
        ...candidates.filter(needsTone),
        ...candidates.filter((c) => !needsTone(c)),
      ])
    }
  }

  // Keep pasted spellings, including less common characters with the same reading.
  convert(text: string) {
    const chars = [...text]
    const choices: Choice[] = []
    let reading = ''
    for (let i = 0; i < chars.length;) {
      let length = Math.min(this.maxWordLength, chars.length - i)
      let word = ''
      let found: string | undefined
      while (length > 0) {
        word = chars.slice(i, i + length).join('')
        found = this.readings.get(word)
        if (found) break
        length--
      }
      if (found) {
        if (/[ㄅ-ㄩˊˇˋ˙]$/.test(reading)) reading += ' '
        choices.push({ start: reading.length, reading: found, word })
        reading += found
        i += length
      } else {
        const char = chars[i++]
        const last = choices.at(-1)
        if (
          last &&
          last.start + last.reading.length === reading.length &&
          /[ㄅ-ㄩ˙]/.test(char)
        )
          reading += ' '
        reading += char
      }
    }
    return { reading, choices }
  }

  suggest(input: string, choices: Choice[] = []) {
    const selected = new Map(choices.map((c) => [c.start, c]))
    const groups = []
    const syllables = Array.from(input.matchAll(/˙?[ㄅ-ㄩ]+[ˇˊˋ˙]?/g))
    for (let i = 0; i < syllables.length;) {
      const first = syllables[i]
      const start = first.index
      const chosen = selected.get(start)
      let count = 1
      let end = start + first[0].length
      let words: Candidate[] = []
      let reading = ''
      let previousEnd = start
      for (let j = i; j < Math.min(syllables.length, i + this.maxWordLength); j++) {
        const next = syllables[j]
        const stop = next.index + next[0].length
        if (
          j > i &&
          (/[^ \t]/.test(input.slice(previousEnd, next.index)) ||
            selected.has(next.index))
        )
          break
        if (chosen && stop > start + chosen.reading.length) break
        const syllable = next[0].replace(/([ㄅ-ㄩ]+)˙/g, '˙$1')
        reading += (j === i ? '' : ' ') + syllable
        previousEnd = stop
        const exact = this.candidates.get(reading)
        if (exact) {
          words = exact
          count = j - i + 1
          end = stop
        }
      }
      const typed = input.slice(start, end)
      const choice = chosen?.reading === typed ? chosen : undefined
      const match = choice ?? words[0]
      // An unfinished syllable offers completions without claiming an exact reading.
      if (!choice && count === 1 && end === input.length) {
        words = words.concat(this.prefixes.get(typed) ?? [])
      }
      groups.push({ start, end, words, choice, match, word: match?.word })
      i += count
    }
    return groups
  }
}

let pending: Promise<ZhuyinDictionary> | undefined

export function loadZhuyinDictionary() {
  pending ??= fetch('/zhuyin/mcbopomofo-3.1.1.gz')
    .then(async (response) => {
      if (!response.ok || !response.body) throw new Error('Dictionary unavailable')
      const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
      return new ZhuyinDictionary(await new Response(stream).text())
    })
    .catch((error) => {
      pending = undefined
      throw error
    })
  return pending
}
