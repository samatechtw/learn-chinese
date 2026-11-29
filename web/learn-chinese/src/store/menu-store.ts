import { IMenuProgress, MenuReading, MenuSkill } from '@learn-chinese/types'
import { LocalStoragePlugin, useModule } from '@samatech/vue-store'

// Menu module progress, kept in the browser. Keyed by menu id.
export interface IMenuState {
  progress: Record<string, IMenuProgress>
  // Terms whose learn card has been shown
  seen: Record<string, Record<string, boolean>>
  capstonePassed: Record<string, boolean>
  // Best first-try capstone score, as a fraction
  capstoneBest: Record<string, number>
  reading: MenuReading
}

const getters = () => ({})

const mutations = (state: IMenuState) => ({
  // `firstTry` answers count toward mastery; any miss counts as a miss
  recordAnswer(
    menuId: string,
    termId: string,
    skill: MenuSkill,
    correct: boolean,
    firstTry: boolean,
  ) {
    const menu = (state.progress[menuId] ??= {})
    const term = (menu[termId] ??= {})
    const stats = (term[skill] ??= { correct: 0, missed: 0 })
    if (!correct) {
      stats.missed += 1
    } else if (firstTry) {
      stats.correct += 1
    }
  },
  markSeen(menuId: string, termIds: string[]) {
    const seen = (state.seen[menuId] ??= {})
    for (const id of termIds) {
      seen[id] = true
    }
  },
  recordCapstone(menuId: string, score: number, passed: boolean) {
    state.capstoneBest[menuId] = Math.max(state.capstoneBest[menuId] ?? 0, score)
    if (passed) {
      state.capstonePassed[menuId] = true
    }
  },
  setReading(reading: MenuReading) {
    state.reading = reading
  },
  resetMenu(menuId: string) {
    delete state.progress[menuId]
    delete state.seen[menuId]
    delete state.capstonePassed[menuId]
    delete state.capstoneBest[menuId]
  },
})

export const menuModule = useModule<
  IMenuState,
  ReturnType<typeof getters>,
  ReturnType<typeof mutations>
>({
  name: 'menu-store',
  version: 2,
  stateInit: () => ({
    progress: {},
    seen: {},
    capstonePassed: {},
    capstoneBest: {},
    reading: 'pinyin',
  }),
  getters,
  mutations,
  plugins: [LocalStoragePlugin],
})
