// Converts tone-marked pinyin (one space-separated syllable per character, like the
// phrase and menu data) to 注音: 'zhū dǔ' → 'ㄓㄨ ㄉㄨˇ', 'jiǎo zi' → 'ㄐㄧㄠˇ ˙ㄗ'.
// An unmarked syllable is neutral tone. Tokens that aren't pinyin pass through.

const TONED: Record<string, [string, number]> = {}
const TONE_ROWS: [string, string][] = [
  ['a', 'āáǎà'],
  ['e', 'ēéěè'],
  ['i', 'īíǐì'],
  ['o', 'ōóǒò'],
  ['u', 'ūúǔù'],
  ['ü', 'ǖǘǚǜ'],
]
for (const [base, marks] of TONE_ROWS) {
  Array.from(marks).forEach((mark, i) => {
    TONED[mark] = [base, i + 1]
  })
}

const TONE_SUFFIX = ['', '', 'ˊ', 'ˇ', 'ˋ']

const INITIALS: Record<string, string> = {
  b: 'ㄅ',
  p: 'ㄆ',
  m: 'ㄇ',
  f: 'ㄈ',
  d: 'ㄉ',
  t: 'ㄊ',
  n: 'ㄋ',
  l: 'ㄌ',
  g: 'ㄍ',
  k: 'ㄎ',
  h: 'ㄏ',
  j: 'ㄐ',
  q: 'ㄑ',
  x: 'ㄒ',
  zh: 'ㄓ',
  ch: 'ㄔ',
  sh: 'ㄕ',
  r: 'ㄖ',
  z: 'ㄗ',
  c: 'ㄘ',
  s: 'ㄙ',
}

const FINALS: Record<string, string> = {
  a: 'ㄚ',
  o: 'ㄛ',
  e: 'ㄜ',
  ai: 'ㄞ',
  ei: 'ㄟ',
  ao: 'ㄠ',
  ou: 'ㄡ',
  an: 'ㄢ',
  en: 'ㄣ',
  ang: 'ㄤ',
  eng: 'ㄥ',
  ong: 'ㄨㄥ',
  i: 'ㄧ',
  ia: 'ㄧㄚ',
  ie: 'ㄧㄝ',
  iao: 'ㄧㄠ',
  iu: 'ㄧㄡ',
  ian: 'ㄧㄢ',
  in: 'ㄧㄣ',
  iang: 'ㄧㄤ',
  ing: 'ㄧㄥ',
  iong: 'ㄩㄥ',
  u: 'ㄨ',
  ua: 'ㄨㄚ',
  uo: 'ㄨㄛ',
  uai: 'ㄨㄞ',
  ui: 'ㄨㄟ',
  uan: 'ㄨㄢ',
  un: 'ㄨㄣ',
  uang: 'ㄨㄤ',
  ü: 'ㄩ',
  üe: 'ㄩㄝ',
  üan: 'ㄩㄢ',
  ün: 'ㄩㄣ',
}

// Syllables without an initial consonant are spelled with y / w in pinyin
const WHOLE: Record<string, string> = {
  er: 'ㄦ',
  yi: 'ㄧ',
  ya: 'ㄧㄚ',
  yo: 'ㄧㄛ',
  ye: 'ㄧㄝ',
  yai: 'ㄧㄞ',
  yao: 'ㄧㄠ',
  you: 'ㄧㄡ',
  yan: 'ㄧㄢ',
  yin: 'ㄧㄣ',
  yang: 'ㄧㄤ',
  ying: 'ㄧㄥ',
  yong: 'ㄩㄥ',
  yu: 'ㄩ',
  yue: 'ㄩㄝ',
  yuan: 'ㄩㄢ',
  yun: 'ㄩㄣ',
  wu: 'ㄨ',
  wa: 'ㄨㄚ',
  wo: 'ㄨㄛ',
  wai: 'ㄨㄞ',
  wei: 'ㄨㄟ',
  wan: 'ㄨㄢ',
  wen: 'ㄨㄣ',
  wang: 'ㄨㄤ',
  weng: 'ㄨㄥ',
}

// zhi, chi, shi, ri, zi, ci, si: the i is silent in 注音
const BARE_I = new Set(['zh', 'ch', 'sh', 'r', 'z', 'c', 's'])

const syllableToZhuyin = (syllable: string): string => {
  let tone = 5
  let plain = ''
  for (const char of syllable.toLowerCase()) {
    const toned = TONED[char]
    if (toned) {
      plain += toned[0]
      tone = toned[1]
    } else {
      plain += char === 'v' ? 'ü' : char
    }
  }
  let body = WHOLE[plain] ?? (FINALS[plain] && plain !== 'i' ? FINALS[plain] : undefined)
  if (!body) {
    const initial = plain.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])/)?.[1]
    if (!initial) return syllable
    let final = plain.slice(initial.length)
    if (final === 'i' && BARE_I.has(initial)) {
      body = INITIALS[initial]
    } else {
      // j, q, x only take ü, which pinyin writes as u
      if ('jqx'.includes(initial) && final.startsWith('u')) {
        final = `ü${final.slice(1)}`
      }
      if (!FINALS[final]) return syllable
      body = INITIALS[initial] + FINALS[final]
    }
  }
  return tone === 5 ? `˙${body}` : body + TONE_SUFFIX[tone]
}

export const pinyinToZhuyin = (pinyin: string): string =>
  pinyin
    .split(' ')
    .map((token) => {
      const [, leading, word, trailing] = token.match(/^(\P{L}*)(\p{L}+)(.*)$/u) ?? []
      return word ? leading + syllableToZhuyin(word) + trailing : token
    })
    .join(' ')

// Reuse the syllable spellings above. Standalone finals use y/w where appropriate.
const spellings = new Map<string, string>()
for (const [final, symbols] of Object.entries(FINALS)) {
  spellings.set(symbols, final)
  for (const [initial, symbol] of Object.entries(INITIALS)) {
    const ending = 'jqx'.includes(initial) ? final.replace('ü', 'u') : final
    spellings.set(symbol + symbols, initial + ending)
  }
}
for (const [pinyin, symbols] of Object.entries(WHOLE)) spellings.set(symbols, pinyin)
for (const initial of BARE_I) spellings.set(INITIALS[initial], initial + 'i')
spellings.set('ㄝ', 'ê')
spellings.set('ㄧㄜ', 'ye')

const accents: Record<string, string> = {
  '': '\u0304',
  ˊ: '\u0301',
  ˇ: '\u030c',
  ˋ: '\u0300',
}

export const zhuyinToPinyin = (reading: string): string =>
  reading.replace(/(˙?)([ㄅ-ㄩ]+)([ˊˇˋ˙]?)/g, (syllable, neutral, body, tone) => {
    const pinyin = spellings.get(body)
    if (!pinyin) return syllable
    if (neutral || tone === '˙') return pinyin
    // Mark a or e first, then o in ou, otherwise the last vowel.
    return pinyin.replace(/[aeê]|o(?=u)|[iouü](?!.*[aeêiouü])/u, (vowel) =>
      (vowel + accents[tone]).normalize('NFC'),
    )
  })
