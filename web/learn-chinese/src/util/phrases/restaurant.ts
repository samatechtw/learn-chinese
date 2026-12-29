import type { IUnit } from '../../types/units'
import { ordered } from './ordered'

export const restaurantUnit: IUnit = {
  id: 'restaurant',
  title: 'Restaurant',
  titleChinese: '餐廳',
  description:
    'Ordering food, reading menus, and common phrases for dining out in Taiwan.',
  icon: '🍜',
  color: '#ea580c',
  phrases: [
    { zh: '菜單', pinyin: 'cài dān', en: 'menu' },
    { zh: '服務生', pinyin: 'fú wù shēng', en: 'waiter / server' },
    { zh: '點餐', pinyin: 'diǎn cān', en: 'to order food' },
    { zh: '買單', pinyin: 'mǎi dān', en: 'the bill / check' },
    { zh: '外帶', pinyin: 'wài dài', en: 'takeout / to go' },
    { zh: '內用', pinyin: 'nèi yòng', en: 'dine in' },
    { zh: '好吃', pinyin: 'hǎo chī', en: 'delicious / tastes good' },
    { zh: '辣', pinyin: 'là', en: 'spicy' },
    { zh: '不辣', pinyin: 'bù là', en: 'not spicy' },
    { zh: '牛肉麵', pinyin: 'niú ròu miàn', en: 'beef noodle soup' },
    { zh: '小籠包', pinyin: 'xiǎo lóng bāo', en: 'soup dumplings' },
    { zh: '珍珠奶茶', pinyin: 'zhēn zhū nǎi chá', en: 'bubble tea' },
    { zh: '幾位', pinyin: 'jǐ wèi', en: 'how many people' },
    { zh: '位子', pinyin: 'wèi zi', en: 'seat / table' },
    { zh: '多少錢', pinyin: 'duō shǎo qián', en: 'how much does it cost' },
    // Practice sentences
    ordered(
      {
        zh: '請 給 我 菜單。',
        pinyin: 'qǐng gěi wǒ cài dān',
        en: 'Please give me the menu.',
        blank: { answer: '單', distractors: ['帶', '用', '餐'] },
      },
      ['好', '很', '用'],
    ),
    {
      zh: '我要外帶。',
      pinyin: 'wǒ yào wài dài',
      en: 'I want takeout.',
      blank: { answer: '外', distractors: ['內', '好', '多'] },
    },
    {
      zh: '服務生，買單！',
      pinyin: 'fú wù shēng mǎi dān',
      en: 'Waiter, the bill please!',
      blank: { answer: '買', distractors: ['菜', '外', '點'] },
    },
    {
      zh: '這個很好吃！',
      pinyin: 'zhè ge hěn hǎo chī',
      en: 'This is very delicious!',
      blank: { answer: '吃', distractors: ['辣', '少', '多'] },
    },
    {
      zh: '有位子嗎？',
      pinyin: 'yǒu wèi zi ma',
      en: 'Are there any seats available?',
      blank: { answer: '位', distractors: ['幾', '多', '好'] },
    },
    {
      zh: '兩位，內用。',
      pinyin: 'liǎng wèi nèi yòng',
      en: 'Two people, dine in.',
      blank: { answer: '內', distractors: ['外', '好', '點'] },
    },
    ordered(
      { zh: '我 要 點 餐。', pinyin: 'wǒ yào diǎn cān', en: 'I want to order food' },
      ['吃', '買', '好'],
    ),
    ordered(
      {
        zh: '外帶 還是 內用？',
        pinyin: 'wài dài hái shì nèi yòng',
        en: 'Takeout or dine in?',
      },
      ['好吃', '謝謝', '服務生'],
    ),
    ordered(
      { zh: '這個 多少 錢？', pinyin: 'zhè ge duō shǎo qián', en: 'How much is this?' },
      ['好吃', '要', '我'],
    ),
  ],
}
