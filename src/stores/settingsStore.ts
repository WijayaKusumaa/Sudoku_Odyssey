import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Settings } from '@/types'

const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  soundEnabled: true,
  musicEnabled: false,
  animationSpeed: 'normal',
  colorblindMode: 'none',
  highlightSameNumbers: true,
  highlightErrors: true,
  autoRemoveNotes: true,
  showTimer: true,
  vibration: true,
  language: 'en',
}

interface SettingsStore {
  settings: Settings
  updateSetting: <K extends keyof Settings>(key: K, value: Settings[K]) => void
  resetSettings: () => void
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,

      updateSetting(key, value) {
        set({ settings: { ...get().settings, [key]: value } })
      },

      resetSettings() {
        set({ settings: DEFAULT_SETTINGS })
      },
    }),
    { name: 'sudoku-settings' }
  )
)
