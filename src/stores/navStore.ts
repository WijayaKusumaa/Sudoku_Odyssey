import { create } from 'zustand'
import type { Screen, GameMode, Difficulty } from '@/types'

interface NavStore {
  screen: Screen
  previousScreen: Screen | null
  pendingMode: GameMode | null
  pendingDifficulty: Difficulty | null

  navigate: (screen: Screen) => void
  goBack: () => void
  setPendingMode: (mode: GameMode) => void
  setPendingDifficulty: (difficulty: Difficulty) => void
}

export const useNavStore = create<NavStore>((set, get) => ({
  screen: 'home',
  previousScreen: null,
  pendingMode: null,
  pendingDifficulty: null,

  navigate(screen) {
    set({ previousScreen: get().screen, screen })
  },

  goBack() {
    const { previousScreen } = get()
    if (previousScreen) set({ screen: previousScreen, previousScreen: null })
    else set({ screen: 'home', previousScreen: null })
  },

  setPendingMode(mode) {
    set({ pendingMode: mode })
  },

  setPendingDifficulty(difficulty) {
    set({ pendingDifficulty: difficulty })
  },
}))
