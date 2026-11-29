import type { RouteRecordRaw } from 'vue-router'

export const chineseRoutes: RouteRecordRaw[] = [
  {
    path: '/chinese',
    name: 'ChineseHome',
    component: () => import('./views/HomePage.vue'),
    meta: { title: 'Learn Chinese' },
  },
  {
    path: '/zhuyin/learn',
    name: 'ZhuyinLearn',
    meta: { title: 'Zhuyin Learn' },
    component: () => import('./views/ZhuyinLearnPage.vue'),
  },
  {
    path: '/zhuyin/quiz',
    name: 'ZhuyinQuiz',
    meta: { title: 'Zhuyin Quiz' },
    component: () => import('./views/ZhuyinQuizPage.vue'),
  },
  {
    path: '/zhuyin/typing',
    name: 'ZhuyinTyping',
    meta: { title: 'Zhuyin Typing' },
    component: () => import('./views/ZhuyinTypingPage.vue'),
  },
  {
    path: '/vocab/quiz',
    name: 'VocabQuiz',
    meta: { title: 'Vocabulary Quiz' },
    component: () => import('./views/VocabQuizPage.vue'),
  },
  {
    path: '/chinese/phrases',
    name: 'ChinesePhrases',
    meta: { title: 'Common Phrases' },
    component: () => import('./views/PhrasesPage.vue'),
  },
  {
    path: '/chinese/menus/:menuId',
    name: 'MenuModule',
    meta: { title: 'Menu' },
    component: () => import('./views/MenuModulePage.vue'),
  },
  {
    path: '/chinese/menus/:menuId/:lessonId',
    name: 'MenuLesson',
    meta: { title: 'Menu Lesson' },
    component: () => import('./views/MenuLessonPage.vue'),
  },
  {
    path: '/units/:unitId',
    name: 'UnitLesson',
    meta: { title: 'Unit Lesson' },
    component: () => import('./views/UnitLessonPage.vue'),
  },
]
