// Run with McBopomofo.app/Contents/Resources/data.txt from an upstream release.
// node tools/scripts/pack-zhuyin.mjs < data.txt > mcbopomofo-VERSION.gz
// https://github.com/openvanilla/McBopomofo/releases
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const entries = []
for (const line of readFileSync(0, 'utf8').split('\n')) {
  const [reading, word, score] = line.split(' ')
  if (!/^[ㄅ-ㄩˊˇˋ˙-]+$/u.test(reading) || !/^\p{Unified_Ideograph}+$/u.test(word))
    continue
  if ([...word].length !== reading.split('-').length) continue
  entries.push({ reading, word, score: Number(score) })
}
entries.sort((a, b) => b.score - a.score)
const rows = entries.map(({ reading, word }) => `${reading} ${word}`)
process.stdout.write(gzipSync(rows.join('\n'), { level: 9 }))
