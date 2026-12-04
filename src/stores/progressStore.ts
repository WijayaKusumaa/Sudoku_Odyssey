import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { PlayerProgress, RankTier, RankDefinition } from '@/types'

// ─────────────────────────────────────────────────────────────
// Rank definitions
// ─────────────────────────────────────────────────────────────

export const RANKS: RankDefinition[] = [
  { tier: 'novice',      label: 'Novice',      minLevel: 1,  maxLevel: 5,  color: '#94a3b8', glowColor: 'rgba(148,163,184,0.4)', icon: '⬡' },
  { tier: 'beginner',    label: 'Beginner',    minLevel: 6,  maxLevel: 15, color: '#22d3ee', glowColor: 'rgba(34,211,238,0.4)',  icon: '◈' },
  { tier: 'explorer',    label: 'Explorer',    minLevel: 16, maxLevel: 30, color: '#34d399', glowColor: 'rgba(52,211,153,0.4)',  icon: '◇' },
  { tier: 'solver',      label: 'Solver',      minLevel: 31, maxLevel: 50, color: '#a78bfa', glowColor: 'rgba(167,139,250,0.4)', icon: '◆' },
  { tier: 'strategist',  label: 'Strategist',  minLevel: 51, maxLevel: 75, color: '#f59e0b', glowColor: 'rgba(245,158,11,0.4)',  icon: '★' },
  { tier: 'master',      label: 'Master',      minLevel: 76, maxLevel: 99, color: '#f97316', glowColor: 'rgba(249,115,22,0.4)',  icon: '✦' },
  { tier: 'grandmaster', label: 'Grandmaster', minLevel: 100, maxLevel: 149, color: '#ec4899', glowColor: 'rgba(236,72,153,0.4)', icon: '✸' },
  { tier: 'legend',      label: 'Legend',      minLevel: 150, maxLevel: 999, color: '#ffd700', glowColor: 'rgba(255,215,0,0.5)',  icon: '♾' },
]

export function getRankForLevel(level: number): RankDefinition {
  return RANKS.find(r => level >= r.minLevel && level <= r.maxLevel) ?? RANKS[0]
}

function xpForLevel(level: number): number {
  return Math.floor(100 * Math.pow(1.15, level - 1))
}

// ─────────────────────────────────────────────────────────────
// XP rewards per difficulty
// ─────────────────────────────────────────────────────────────

export const XP_REWARDS = {
  beginner: 25,
  easy:     50,
  medium:   100,
  hard:     200,
  expert:   400,
  master:   800,
} as const

export const COIN_REWARDS = {
  beginner: 5,
  easy:     10,
  medium:   20,
  hard:     40,
  expert:   80,
  master:   160,
} as const

// ─────────────────────────────────────────────────────────────
// Store
// ─────────────────────────────────────────────────────────────

interface ProgressStore {
  progress: PlayerProgress
  addXP: (amount: number) => { levelsGained: number; newRank: RankTier | null }
  addCoins: (amount: number) => void
  spendCoins: (amount: number) => boolean
  addStars: (amount: number) => void
}

const INITIAL_PROGRESS: PlayerProgress = {
  xp: 0,
  level: 1,
  rank: 'novice',
  coins: 0,
  stars: 0,
  nextLevelXP: xpForLevel(1),
}

export const useProgressStore = create<ProgressStore>()(
  persist(
    (set, get) => ({
      progress: INITIAL_PROGRESS,

      addXP(amount) {
        const { progress } = get()
        let { xp, level, rank } = progress
        xp += amount
        let levelsGained = 0
        let newRank: RankTier | null = null

        while (xp >= xpForLevel(level)) {
          xp -= xpForLevel(level)
          level++
          levelsGained++
        }

        const rankDef = getRankForLevel(level)
        if (rankDef.tier !== rank) {
          newRank = rankDef.tier
          rank = rankDef.tier
        }

        set({
          progress: {
            ...progress,
            xp,
            level,
            rank,
            nextLevelXP: xpForLevel(level),
          },
        })

        return { levelsGained, newRank }
      },

      addCoins(amount) {
        const { progress } = get()
        set({ progress: { ...progress, coins: progress.coins + amount } })
      },

      spendCoins(amount) {
        const { progress } = get()
        if (progress.coins < amount) return false
        set({ progress: { ...progress, coins: progress.coins - amount } })
        return true
      },

      addStars(amount) {
        const { progress } = get()
        set({ progress: { ...progress, stars: progress.stars + amount } })
      },
    }),
    { name: 'sudoku-progress' }
  )
)
