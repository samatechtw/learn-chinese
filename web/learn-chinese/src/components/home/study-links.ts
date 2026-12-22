import { ts } from '@frontend/i18n'
import { RouteLocationRaw } from 'vue-router'
import { allMenus } from '@learn-chinese/util/menus'
import { allUnits } from '@learn-chinese/util/units'

export interface StudyLink {
  to: RouteLocationRaw
  icon: string
  color: string
  title: string
  titleChinese?: string
  description: string
}

const entries: StudyLink[] = [
  ...allUnits.map((unit) => ({
    to: { name: 'UnitLesson', params: { unitId: unit.id } },
    icon: unit.id,
    color: unit.color,
    title: unit.title,
    titleChinese: unit.titleChinese,
    description: unit.description,
  })),
  ...allMenus.map((menu) => ({
    to: { name: 'MenuModule', params: { menuId: menu.id } },
    icon: 'menu',
    color: menu.color,
    title: menu.title,
    titleChinese: menu.titleChinese,
    description: menu.description,
  })),
]

function tool(
  name: string,
  title: string,
  description: string,
  icon: string,
  color: string,
  query?: Record<string, string>,
): StudyLink {
  return {
    to: { name, query },
    title: ts(title)!,
    description: ts(description)!,
    icon,
    color,
  }
}

export const studySections = [
  {
    title: 'Zhuyin',
    links: [
      tool('ZhuyinLearn', 'zhuyin.symbols', 'zhuyin.learn_tool', 'book', '#146eb4'),
      tool('ZhuyinQuiz', 'zhuyin.quiz', 'zhuyin.quiz_text', 'quiz', '#7a55bf'),
      tool('ZhuyinTyping', 'typing', 'zhuyin.typing_options_text', 'keyboard', '#008577'),
    ],
  },
  {
    title: 'Vocabulary',
    links: [
      tool('VocabQuiz', 'vocab.quiz', 'vocab.quiz_text', 'cards', '#bc5413'),
      tool('ChinesePhrases', 'phrases.title', 'phrases.tool_text', 'chat', '#b73f75'),
      tool('ZhuyinTyping', 'lists.title', 'lists.description', 'lists', '#495ec8', {
        lists: 'open',
      }),
    ],
  },
  { title: 'Learning Units', links: entries },
]
