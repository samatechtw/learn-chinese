import type { IUnit } from '../../types/units'
import { ordered } from './ordered'

export const travelUnit: IUnit = {
  id: 'travel',
  title: 'Travel & Transport',
  titleChinese: '交通',
  description:
    'Getting around Taiwan — vehicles, directions, asking for help, and navigating public transit.',
  icon: '🚇',
  color: '#0369a1',
  phrases: [
    // Vehicles
    { zh: '腳踏車', pinyin: 'jiǎo tà chē', en: 'bicycle' },
    { zh: '機車', pinyin: 'jī chē', en: 'scooter / motorcycle' },
    { zh: '公車', pinyin: 'gōng chē', en: 'bus' },
    { zh: '捷運', pinyin: 'jié yùn', en: 'MRT / metro' },
    { zh: '計程車', pinyin: 'jì chéng chē', en: 'taxi' },
    { zh: '高鐵', pinyin: 'gāo tiě', en: 'high-speed rail' },
    { zh: '飛機', pinyin: 'fēi jī', en: 'airplane' },
    { zh: '火車', pinyin: 'huǒ chē', en: 'train' },
    // Directions
    { zh: '左轉', pinyin: 'zuǒ zhuǎn', en: 'turn left' },
    { zh: '右轉', pinyin: 'yòu zhuǎn', en: 'turn right' },
    { zh: '直走', pinyin: 'zhí zǒu', en: 'go straight' },
    { zh: '北', pinyin: 'běi', en: 'north' },
    { zh: '南', pinyin: 'nán', en: 'south' },
    { zh: '東', pinyin: 'dōng', en: 'east' },
    { zh: '西', pinyin: 'xī', en: 'west' },
    // Asking for help
    { zh: '請問', pinyin: 'qǐng wèn', en: 'excuse me / may I ask' },
    { zh: '迷路', pinyin: 'mí lù', en: 'to get lost' },
    // Transit vocabulary
    { zh: '月台', pinyin: 'yuè tái', en: 'platform' },
    { zh: '票', pinyin: 'piào', en: 'ticket' },
    { zh: '附近', pinyin: 'fù jìn', en: 'nearby' },
    { zh: '出發', pinyin: 'chū fā', en: 'to depart / set off' },
    { zh: '到達', pinyin: 'dào dá', en: 'to arrive' },
    // Practice sentences
    {
      zh: '我在等公車。',
      pinyin: 'wǒ zài děng gōng chē',
      en: 'I am waiting for the bus.',
      blank: { answer: '公', distractors: ['機', '計', '火'] },
    },
    {
      zh: '請問，捷運站在哪裡？',
      pinyin: 'qǐng wèn jié yùn zhàn zài nǎ lǐ',
      en: 'Excuse me, where is the MRT station?',
      blank: { answer: '問', distractors: ['走', '發', '到'] },
    },
    {
      zh: '直走就到了。',
      pinyin: 'zhí zǒu jiù dào le',
      en: "Go straight ahead and you'll be there.",
      blank: { answer: '直', distractors: ['左', '右', '北'] },
    },
    {
      zh: '我迷路了，可以幫我嗎？',
      pinyin: 'wǒ mí lù le kě yǐ bāng wǒ ma',
      en: "I'm lost, can you help me?",
      blank: { answer: '迷', distractors: ['找', '走', '出'] },
    },
    {
      zh: '月台在哪裡？',
      pinyin: 'yuè tái zài nǎ lǐ',
      en: 'Where is the platform?',
      blank: { answer: '台', distractors: ['站', '路', '程'] },
    },
    {
      zh: '飛機幾點出發？',
      pinyin: 'fēi jī jǐ diǎn chū fā',
      en: 'What time does the plane depart?',
      blank: { answer: '發', distractors: ['到', '站', '走'] },
    },
    ordered(
      {
        zh: '請問 怎麼 去 火車站？',
        pinyin: 'qǐng wèn zěn me qù huǒ chē zhàn',
        en: 'Excuse me, how do I get to the train station?',
      },
      ['我', '捷運', '票'],
    ),
    ordered(
      {
        zh: '在 這裡 停 一下。',
        pinyin: 'zài zhè lǐ tíng yī xià',
        en: 'Stop here for a moment.',
      },
      ['我', '去', '轉'],
    ),
    ordered(
      {
        zh: '我 要 買 兩張票。',
        pinyin: 'wǒ yào mǎi liǎng zhāng piào',
        en: 'I want to buy two tickets.',
      },
      ['出發', '附近', '高鐵'],
    ),
    ordered(
      {
        zh: '請問 附近 有 公車站 嗎？',
        pinyin: 'qǐng wèn fù jìn yǒu gōng chē zhàn ma',
        en: 'Excuse me, is there a bus stop nearby?',
      },
      ['去', '我', '捷運'],
    ),
  ],
}
