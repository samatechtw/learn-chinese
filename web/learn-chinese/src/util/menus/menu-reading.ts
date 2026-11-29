import { MenuReading } from '@learn-chinese/types'
import { pinyinToZhuyin } from '@learn-chinese/util/zhuyin'

// A pronunciation in the learner's chosen reading
export const showReading = (pinyin: string, reading: MenuReading): string =>
  reading === 'zhuyin' ? pinyinToZhuyin(pinyin) : pinyin
