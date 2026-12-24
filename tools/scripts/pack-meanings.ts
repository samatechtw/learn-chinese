// From the repo root, run pnpm exec tsx tools/scripts/pack-meanings.ts < cedict_1_0_ts_utf-8_mdbg.txt
import { readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { phraseSections } from '../../web/learn-chinese/src/util/phrases/phrases'
import { restaurantUnit } from '../../web/learn-chinese/src/util/units/restaurant'
import { travelUnit } from '../../web/learn-chinese/src/util/units/travel'
import { ZhuyinDictionary } from '../../web/learn-chinese/src/util/zhuyin/dictionary'
import { pinyinToZhuyin } from '../../web/learn-chinese/src/util/zhuyin/pinyin-to-zhuyin'

const dir = 'web/frontend/public/zhuyin'
const dictionary = new ZhuyinDictionary(
  gunzipSync(readFileSync(dir + '/mcbopomofo-3.1.1.gz')).toString(),
)
const meanings = new Map<string, string>()

function numberedReading(pinyin: string) {
  return pinyin.replace(/([a-z:]+)([1-5])/gi, (_, body, tone) => {
    const neutral = pinyinToZhuyin(body.replace('u:', 'ü'))
    return tone === '5' ? neutral : neutral.slice(1) + ['', '', 'ˊ', 'ˇ', 'ˋ'][tone]
  })
}

// Skip ambiguous headwords, cross-references and long definitions. Keep all remaining senses.
const seen = new Map<string, string>()
for (const line of readFileSync(0, 'utf8').split(/\r?\n/)) {
  const match = line.match(/^(\p{Unified_Ideograph}+) \S+ \[([^\]]+)\] \/(.+)\/$/u)
  if (!match) continue
  const [, word, pinyin, senses] = match
  const previous = seen.get(word)
  if (previous) {
    meanings.delete(previous)
    continue
  }
  const reading = numberedReading(pinyin)
  const key = word + ' ' + reading
  seen.set(word, key)
  const meaning = senses
    .split('/')
    .filter((s) => !/^(CL:|also pr\.|Taiwan pr\.)/.test(s))
    .join('; ')
  if (!meaning || meaning.length > 100 || /[[\]\p{Script=Han}]/u.test(meaning)) continue
  if (!/^[ㄅ-ㄩˊˇˋ˙ ]+$/.test(reading) || reading.split(' ').length !== [...word].length)
    continue
  meanings.set(key, meaning)
}

// Prefer the shorter definitions already used in lessons and beginner lists.
for (const level of [
  'level-5',
  'level-4',
  'level-3',
  'level-2',
  'level-1',
  'novice-2',
  'novice-1',
]) {
  const data = readFileSync('backend/learn-api/data/tocfl-' + level + '.json', 'utf8')
  for (const { word, reading, meaning } of JSON.parse(data)) {
    meanings.set(word + ' ' + reading, meaning)
  }
}

function addPhrase(word: string, meaning: string, pinyin?: string) {
  const { reading } = dictionary.convert(word.replace(/\p{P}+/gu, ' '))
  meanings.set(word + ' ' + reading, meaning)
  if (pinyin)
    meanings.set(word + ' ' + pinyinToZhuyin(pinyin.replace(/\p{P}/gu, '')), meaning)
}

for (const unit of [restaurantUnit, travelUnit]) {
  for (const { chinese, english } of unit.phrases) addPhrase(chinese, english)
}
for (const section of phraseSections) {
  for (const { zh, en, pinyin } of section.phrases) {
    addPhrase(zh.replace(/[。！？]+$/, ''), en, pinyin)
  }
}

// Everyday expressions missing from the dictionary or pronounced differently in Taiwan.
addPhrase('你好嗎', 'How are you?', 'nǐ hǎo ma')
addPhrase('不會', "Can't / won't / you're welcome")
addPhrase('謝謝', 'Thank you')
addPhrase('不知道', "Don't know")
addPhrase('我不知道', "I don't know", 'wǒ bù zhī dào')
addPhrase('聽不懂', "Can't understand what's being said")
addPhrase('我聽不懂', "I don't understand what you're saying")
addPhrase('有會員碼嗎', 'Do you have a membership code?', 'yǒu huì yuán mǎ ma')
addPhrase('載具', 'E-receipt carrier (Taiwan)')

const json = JSON.stringify(Object.fromEntries(meanings))
writeFileSync(dir + '/meanings.gz', gzipSync(json, { level: 9 }))
