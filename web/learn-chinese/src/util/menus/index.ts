import dumplingMenuPhoto from '@learn-chinese/assets/menus/dumpling-menu.jpg'
import { IMenu, IMenuLesson } from '@learn-chinese/types'
import { dumplingMenu as dumplingMenuData } from './dumpling-menu'

export * from './menu-audio'
export { validateMenu } from './validate-menu'

// The data files stay import-free for the TTS tooling, so photos are attached here.
export const dumplingMenu: IMenu = { ...dumplingMenuData, photo: dumplingMenuPhoto }

export const allMenus: IMenu[] = [dumplingMenu]

export const getMenu = (id: string): IMenu | undefined =>
  allMenus.find((m) => m.id === id)

export const getMenuLesson = (menu: IMenu, lessonId: string): IMenuLesson | undefined =>
  menu.lessons.find((l) => l.id === lessonId)
export * from './build-menu-questions'
export * from './menu-rows'
export * from './menu-reading'
