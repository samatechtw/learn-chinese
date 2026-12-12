import { describe, expect, it } from 'vitest'
import { pinyinToZhuyin, zhuyinToPinyin } from './pinyin-to-zhuyin'

describe('Pinyin and Zhuyin', () => {
  it.each([
    ['nǐ hǎo yín háng', 'ㄋㄧˇ ㄏㄠˇ ㄧㄣˊ ㄏㄤˊ'],
    ['liú guì xué', 'ㄌㄧㄡˊ ㄍㄨㄟˋ ㄒㄩㄝˊ'],
    ['zhū dǔ', 'ㄓㄨ ㄉㄨˇ'],
    ['jiǎo zi', 'ㄐㄧㄠˇ ˙ㄗ'],
    ['xuě cài ròu sī miàn', 'ㄒㄩㄝˇ ㄘㄞˋ ㄖㄡˋ ㄙ ㄇㄧㄢˋ'],
    ['yī lǜ', 'ㄧ ㄌㄩˋ'],
    ['yuán yòng wǎn', 'ㄩㄢˊ ㄩㄥˋ ㄨㄢˇ'],
    ['qù jūn xióng', 'ㄑㄩˋ ㄐㄩㄣ ㄒㄩㄥˊ'],
    ['zhī chī shí rì zì cí sì', 'ㄓ ㄔ ㄕˊ ㄖˋ ㄗˋ ㄘˊ ㄙˋ'],
    ['èr ān ōu', 'ㄦˋ ㄢ ㄡ'],
    ['guō tiē liǎng zhōng', 'ㄍㄨㄛ ㄊㄧㄝ ㄌㄧㄤˇ ㄓㄨㄥ'],
    ['nǐ chī bǎo le ma?', 'ㄋㄧˇ ㄔ ㄅㄠˇ ˙ㄌㄜ ˙ㄇㄚ?'],
    ['dà de (xiǎo), liǎng', 'ㄉㄚˋ ˙ㄉㄜ (ㄒㄧㄠˇ), ㄌㄧㄤˇ'],
  ])('%s → %s', (pinyin, zhuyin) => {
    expect(pinyinToZhuyin(pinyin)).toBe(zhuyin)
    expect(zhuyinToPinyin(zhuyin)).toBe(pinyin)
  })
})
