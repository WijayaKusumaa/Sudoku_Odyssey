import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { PlayerStats, GameMode, Difficulty, ModeStats } from '@/types'
import { todayString } from '@/utils/formatting'

// ─────────────────────────────────────────────────────────────
// Default mode stats
// ─────────────────────────────────────────────────────────────

function defaultModeStats(): ModeStats {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    fastestTime: 0,
    totalTime: 0,
    hintsUsed: 0,
    totalMistakes: 0,
    bestStreak: 0,
    currentStreak: 0,
    lastPlayedAt: 0,
    noHintWins: 0,
  }
}

const MODES: GameMode[] = ['classic','killer','hyper','diagonal','mini','samurai','jigsaw','daily','endless']

function defaultStats(): PlayerStats {
  return {
    totalGamesPlayed: 0,
    totalGamesWon: 0,
    totalTimeSpent: 0,
    totalHintsUsed: 0,
    totalMistakes: 0,
    longestStreak: 0,
    currentStreak: 0,
    perfectGames: 0,
    dailyStreak: 0,
    lastDailyAt: '',
    dailyCompletedDates: [],
    byMode: Object.fromEntries(MODES.map(m => [m, defaultModeStats()])) as Record<GameMode, ModeStats>,
    byDifficulty: {
      beginner: defaultModeStats(),
      easy: defaultModeStats(),
      medium: defaultModeStats(),
      hard: defaultModeStats(),
      expert: defaultModeStats(),
      master: defaultModeStats(),
    },
  }
}

// ─────────────────────────────────────────────────────────────
// Store
// ─────────────────────────────────────────────────────────────

interface StatsStore {
  stats: PlayerStats

  recordGame: (opts: {
    mode: GameMode
    difficulty: Difficulty
    won: boolean
    time: number
    hints: number
    mistakes: number
  }) => void

  recordDailyComplete: () => void
  resetStats: () => void
}

export const useStatsStore = create<StatsStore>()(
  persist(
    (set, get) => ({
      stats: defaultStats(),

      recordGame({ mode, difficulty, won, time, hints, mistakes }) {
        const { stats } = get()

        const updateMode = (s: ModeStats): ModeStats => {
          const newStreak = won ? s.currentStreak + 1 : 0
          return {
            ...s,
            gamesPlayed: s.gamesPlayed + 1,
            gamesWon: s.gamesWon + (won ? 1 : 0),
            fastestTime: won
              ? s.fastestTime === 0 ? time : Math.min(s.fastestTime, time)
              : s.fastestTime,
            totalTime: s.totalTime + time,
            hintsUsed: s.hintsUsed + hints,
            totalMistakes: s.totalMistakes + mistakes,
            currentStreak: newStreak,
            bestStreak: Math.max(s.bestStreak, newStreak),
            lastPlayedAt: Date.now(),
            noHintWins: (s.noHintWins ?? 0) + (won && hints === 0 ? 1 : 0),
          }
        }

        const byMode = { ...stats.byMode, [mode]: updateMode(stats.byMode[mode]) }
        const byDifficulty = { ...stats.byDifficulty, [difficulty]: updateMode(stats.byDifficulty[difficulty]) }

        const newGlobalStreak = won ? stats.currentStreak + 1 : 0

        set({
          stats: {
            ...stats,
            totalGamesPlayed: stats.totalGamesPlayed + 1,
            totalGamesWon: stats.totalGamesWon + (won ? 1 : 0),
            totalTimeSpent: stats.totalTimeSpent + time,
            totalHintsUsed: stats.totalHintsUsed + hints,
            totalMistakes: stats.totalMistakes + mistakes,
            currentStreak: newGlobalStreak,
            longestStreak: Math.max(stats.longestStreak, newGlobalStreak),
            perfectGames: won && hints === 0 && mistakes === 0
              ? stats.perfectGames + 1
              : stats.perfectGames,
            byMode,
            byDifficulty,
          },
        })
      },

      recordDailyComplete() {
        const { stats } = get()
        const today = todayString()
        const lastDate = stats.lastDailyAt

        let dailyStreak = stats.dailyStreak
        if (lastDate) {
          const [ly, lm, ld] = lastDate.split('-').map(Number)
          const [ty, tm, td] = today.split('-').map(Number)
          const last = new Date(ly, (lm || 1) - 1, ld || 1)
          const todayDate = new Date(ty, (tm || 1) - 1, td || 1)
          const diff = Math.round((todayDate.getTime() - last.getTime()) / 86400000)
          dailyStreak = diff === 1 ? dailyStreak + 1 : diff === 0 ? dailyStreak : 1
        } else {
          dailyStreak = 1
        }

        const existingDates = stats.dailyCompletedDates ?? []
        const dailyCompletedDates = existingDates.includes(today)
          ? existingDates
          : [...existingDates, today].slice(-60)

        set({
          stats: { ...stats, dailyStreak, lastDailyAt: today, dailyCompletedDates },
        })
      },

      resetStats() {
        set({ stats: defaultStats() })
      },
    }),
    { name: 'sudoku-stats' }
  )
)
