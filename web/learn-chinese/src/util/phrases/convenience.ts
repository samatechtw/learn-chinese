import type { IUnit } from '../../types/units'
import { ordered } from './ordered'

export const convenienceUnit: IUnit = {
  id: 'convenience',
  title: 'Convenience Store',
  titleChinese: '便利商店',
  description:
    'Understand checkout questions about receipts, rewards, heating food, and payment.',
  icon: '🏪',
  color: '#08796b',
  phrases: [
    {
      zh: '有會員嗎？',
      pinyin: 'yǒu huì yuán ma',
      en: 'Do you have a membership?',
      blank: { answer: '會員', distractors: ['密碼', '現金', '袋子'] },
    },
    {
      zh: '有載具嗎？',
      pinyin: 'yǒu zài jù ma',
      en: 'Do you have an electronic receipt carrier?',
      blank: { answer: '載具', distractors: ['統編', '會員', '折價券'] },
    },
    { zh: '有統編嗎？', pinyin: 'yǒu tǒng biān ma', en: 'Do you need a company tax ID?' },
    {
      zh: '要袋子嗎？',
      pinyin: 'yào dài zi ma',
      en: 'Do you need a bag?',
      blank: { answer: '袋子', distractors: ['點數', '發票', '現金'] },
    },
    ordered(
      {
        zh: '發票 要 印 出來 嗎？',
        pinyin: 'fā piào yào yìn chū lái ma',
        en: 'Do you need a printed receipt?',
      },
      ['輸入', '袋子'],
    ),
    {
      zh: '需要微波嗎？',
      pinyin: 'xū yào wéi bō ma',
      en: 'Do you need this microwaved?',
      blank: { answer: '微波', distractors: ['簽名', '刷卡', '集點'] },
    },
    { zh: '要加熱嗎？', pinyin: 'yào jiā rè ma', en: 'Do you need this heated up?' },
    {
      zh: '有要集點嗎？',
      pinyin: 'yǒu yào jí diǎn ma',
      en: 'Are you collecting reward points?',
    },
    {
      zh: '有折價券嗎？',
      pinyin: 'yǒu zhé jià quàn ma',
      en: 'Do you have a discount coupon?',
      blank: { answer: '折價券', distractors: ['會員', '載具', '統編'] },
    },
    ordered(
      {
        zh: '第二 件 半價',
        pinyin: 'dì èr jiàn bàn jià',
        en: 'Second item is half-price.',
      },
      ['送', '塊'],
    ),
    { zh: '買一送一', pinyin: 'mǎi yī sòng yī', en: 'Buy one, get one free.' },
    ordered(
      {
        zh: '現金 還是 刷卡？',
        pinyin: 'xiàn jīn hái shì shuā kǎ',
        en: 'Cash or credit card?',
      },
      ['集點', '要'],
    ),
    { zh: '怎麼付款？', pinyin: 'zěn me fù kuǎn', en: 'How would you like to pay?' },
    {
      zh: '要用點數折抵嗎？',
      pinyin: 'yào yòng diǎn shù zhé dǐ ma',
      en: 'Would you like to redeem your points?',
      blank: { answer: '折抵', distractors: ['感應', '加熱', '付款'] },
    },
    { zh: '感應就好', pinyin: 'gǎn yìng jiù hǎo', en: 'Just tap your card.' },
    ordered(
      { zh: '請 輸入 密碼', pinyin: 'qǐng shū rù mì mǎ', en: 'Please enter your PIN.' },
      ['簽名', '會員'],
    ),
    { zh: '幫我簽名', pinyin: 'bāng wǒ qiān míng', en: 'Please sign here.' },
    ordered(
      { zh: '找 您 十 塊', pinyin: 'zhǎo nín shí kuài', en: "Here's your NT$10 change." },
      ['件', '送'],
    ),
    { zh: '這樣就好嗎？', pinyin: 'zhè yàng jiù hǎo ma', en: 'Is that everything?' },
  ],
}
