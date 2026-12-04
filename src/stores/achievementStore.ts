import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AchievementDefinition, AchievementState, PlayerStats, PlayerProgress } from '@/types'

// ─────────────────────────────────────────────────────────────
// Achievement Definitions
// ─────────────────────────────────────────────────────────────

export const ACHIEVEMENTS: AchievementDefinition[] = [
  // ── Beginner ──────────────────────────────────────────────
  {
    id: 'first_puzzle',
    category: 'beginner',
    title: 'First Steps',
    description: 'Complete your first puzzle',
    icon: '🎯',
    xpReward: 100,
    coinReward: 20,
    condition: (stats) => stats.totalGamesWon >= 1,
  },
  {
    id: 'five_puzzles',
    category: 'beginner',
    title: 'Warm Up',
    description: 'Complete 5 puzzles',
    icon: '🔥',
    xpReward: 200,
    coinReward: 40,
    condition: (stats) => stats.totalGamesWon >= 5,
  },
  {
    id: 'twenty_five_puzzles',
    category: 'beginner',
    title: 'Getting Started',
    description: 'Complete 25 puzzles',
    icon: '⭐',
    xpReward: 500,
    coinReward: 100,
    condition: (stats) => stats.totalGamesWon >= 25,
  },
  {
    id: 'hundred_puzzles',
    category: 'beginner',
    title: 'Century Solver',
    description: 'Complete 100 puzzles',
    icon: '💯',
    xpReward: 1000,
    coinReward: 200,
    condition: (stats) => stats.totalGamesWon >= 100,
  },

  // ── Speed ──────────────────────────────────────────────────
  {
    id: 'speed_easy',
    category: 'speed',
    title: 'Quick Draw',
    description: 'Solve an Easy puzzle under 5 minutes',
    icon: '⚡',
    xpReward: 300,
    coinReward: 60,
    condition: (stats) => stats.byDifficulty.easy.fastestTime > 0 && stats.byDifficulty.easy.fastestTime < 300,
  },
  {
    id: 'speed_medium',
    category: 'speed',
    title: 'Lightning Mind',
    description: 'Solve a Medium puzzle under 8 minutes',
    icon: '🌩',
    xpReward: 500,
    coinReward: 100,
    condition: (stats) => stats.byDifficulty.medium.fastestTime > 0 && stats.byDifficulty.medium.fastestTime < 480,
  },
  {
    id: 'speed_hard',
    category: 'speed',
    title: 'Storm Chaser',
    description: 'Solve a Hard puzzle under 15 minutes',
    icon: '🌪',
    xpReward: 800,
    coinReward: 160,
    condition: (stats) => stats.byDifficulty.hard.fastestTime > 0 && stats.byDifficulty.hard.fastestTime < 900,
  },
  {
    id: 'speed_expert',
    category: 'speed',
    title: 'Blitz Expert',
    description: 'Solve an Expert puzzle under 20 minutes',
    icon: '💨',
    xpReward: 1500,
    coinReward: 300,
    condition: (stats) => stats.byDifficulty.expert.fastestTime > 0 && stats.byDifficulty.expert.fastestTime < 1200,
  },

  // ── Streak ─────────────────────────────────────────────────
  {
    id: 'streak_3',
    category: 'streak',
    title: 'On a Roll',
    description: 'Win 3 games in a row',
    icon: '🔗',
    xpReward: 150,
    coinReward: 30,
    condition: (stats) => stats.longestStreak >= 3,
  },
  {
    id: 'streak_10',
    category: 'streak',
    title: 'Unstoppable',
    description: 'Win 10 games in a row',
    icon: '⛓',
    xpReward: 500,
    coinReward: 100,
    condition: (stats) => stats.longestStreak >= 10,
  },
  {
    id: 'streak_25',
    category: 'streak',
    title: 'Dominator',
    description: 'Win 25 games in a row',
    icon: '👑',
    xpReward: 1500,
    coinReward: 300,
    condition: (stats) => stats.longestStreak >= 25,
  },
  {
    id: 'daily_7',
    category: 'daily',
    title: 'Week Warrior',
    description: 'Complete daily puzzles 7 days in a row',
    icon: '📅',
    xpReward: 700,
    coinReward: 140,
    condition: (stats) => stats.dailyStreak >= 7,
  },
  {
    id: 'daily_30',
    category: 'daily',
    title: 'Monthly Devotion',
    description: 'Complete daily puzzles 30 days in a row',
    icon: '🗓',
    xpReward: 3000,
    coinReward: 600,
    condition: (stats) => stats.dailyStreak >= 30,
  },

  // ── Perfection ─────────────────────────────────────────────
  {
    id: 'perfect_1',
    category: 'perfection',
    title: 'Flawless',
    description: 'Complete a puzzle with no hints and no mistakes',
    icon: '✨',
    xpReward: 400,
    coinReward: 80,
    condition: (stats) => stats.perfectGames >= 1,
  },
  {
    id: 'perfect_10',
    category: 'perfection',
    title: 'Pure Genius',
    description: 'Complete 10 perfect puzzles',
    icon: '💎',
    xpReward: 2000,
    coinReward: 400,
    condition: (stats) => stats.perfectGames >= 10,
  },

  // ── Game Modes ─────────────────────────────────────────────
  {
    id: 'killer_win',
    category: 'modes',
    title: 'Cage Fighter',
    description: 'Complete a Killer Sudoku puzzle',
    icon: '🗡',
    xpReward: 600,
    coinReward: 120,
    condition: (stats) => stats.byMode.killer.gamesWon >= 1,
  },
  {
    id: 'diagonal_win',
    category: 'modes',
    title: 'Diagonal Thinker',
    description: 'Complete a Diagonal Sudoku puzzle',
    icon: '↗',
    xpReward: 400,
    coinReward: 80,
    condition: (stats) => stats.byMode.diagonal.gamesWon >= 1,
  },
  {
    id: 'samurai_win',
    category: 'modes',
    title: 'Samurai Spirit',
    description: 'Complete a Samurai Sudoku puzzle',
    icon: '⚔',
    xpReward: 1000,
    coinReward: 200,
    condition: (stats) => stats.byMode.samurai.gamesWon >= 1,
  },
  {
    id: 'all_modes',
    category: 'modes',
    title: 'Jack of All Trades',
    description: 'Complete at least one puzzle in every mode',
    icon: '🌐',
    xpReward: 5000,
    coinReward: 1000,
    condition: (stats) =>
      ['classic','killer','hyper','diagonal','mini','samurai','jigsaw','daily'].every(
        m => stats.byMode[m as import('@/types').GameMode].gamesWon >= 1
      ),
  },

  // ── Progression ────────────────────────────────────────────
  {
    id: 'level_10',
    category: 'progression',
    title: 'Rising Star',
    description: 'Reach Level 10',
    icon: '📈',
    xpReward: 0,
    coinReward: 100,
    condition: (_stats, progress) => progress.level >= 10,
  },
  {
    id: 'level_50',
    category: 'progression',
    title: 'Veteran',
    description: 'Reach Level 50',
    icon: '🏅',
    xpReward: 0,
    coinReward: 500,
    condition: (_stats, progress) => progress.level >= 50,
  },
  {
    id: 'level_100',
    category: 'progression',
    title: 'Centurion',
    description: 'Reach Level 100',
    icon: '🏆',
    xpReward: 0,
    coinReward: 2000,
    condition: (_stats, progress) => progress.level >= 100,
  },
  {
    id: 'master_rank',
    category: 'progression',
    title: 'Master of Sudoku',
    description: 'Achieve Master rank',
    icon: '🔮',
    xpReward: 0,
    coinReward: 5000,
    condition: (_stats, progress) =>
      ['master','grandmaster','legend'].includes(progress.rank),
  },

  // ── Hardcore ───────────────────────────────────────────────
  {
    id: 'master_win',
    category: 'hardcore',
    title: 'Grandmaster',
    description: 'Complete a Master difficulty puzzle',
    icon: '🎖',
    xpReward: 2000,
    coinReward: 400,
    condition: (stats) => stats.byDifficulty.master.gamesWon >= 1,
  },
  {
    id: 'no_hint_hard',
    category: 'hardcore',
    title: 'Purist',
    description: 'Complete a Hard puzzle without any hints',
    icon: '🦅',
    xpReward: 1000,
    coinReward: 200,
    condition: (stats) =>
      (stats.byDifficulty.hard.noHintWins ?? 0) >= 1 ||
      (stats.byDifficulty.hard.gamesWon > 0 && stats.byDifficulty.hard.hintsUsed === 0),
  },
  {
    id: 'thousand_hours',
    category: 'hardcore',
    title: 'Thousand Hours',
    description: 'Spend 1000 hours solving puzzles',
    icon: '⌛',
    xpReward: 10000,
    coinReward: 5000,
    condition: (stats) => stats.totalTimeSpent >= 3_600_000,
  },
]

// ─────────────────────────────────────────────────────────────
// Store
// ─────────────────────────────────────────────────────────────

interface AchievementStore {
  states: AchievementState[]
  notifications: string[]   // achievement IDs pending display

  checkAchievements: (stats: PlayerStats, progress: PlayerProgress) => string[]
  dismissNotification: (id: string) => void
  getUnlocked: () => AchievementState[]
}

export const useAchievementStore = create<AchievementStore>()(
  persist(
    (set, get) => ({
      states: ACHIEVEMENTS.map(a => ({ id: a.id, unlocked: false })),
      notifications: [],

      checkAchievements(stats, progress) {
        const { states } = get()
        const newlyUnlocked: string[] = []

        const newStates = states.map(s => {
          if (s.unlocked) return s
          const def = ACHIEVEMENTS.find(a => a.id === s.id)
          if (!def) return s
          if (def.condition(stats, progress)) {
            newlyUnlocked.push(s.id)
            return { ...s, unlocked: true, unlockedAt: Date.now() }
          }
          return s
        })

        if (newlyUnlocked.length > 0) {
          set({
            states: newStates,
            notifications: [...get().notifications, ...newlyUnlocked],
          })
        }

        return newlyUnlocked
      },

      dismissNotification(id) {
        set({ notifications: get().notifications.filter(n => n !== id) })
      },

      getUnlocked() {
        return get().states.filter(s => s.unlocked)
      },
    }),
    { name: 'sudoku-achievements' }
  )
)
