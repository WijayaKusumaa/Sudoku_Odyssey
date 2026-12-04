// ============================================================
// SUDOKU ODYSSEY — TYPE DEFINITIONS
// ============================================================

// ─────────────────────────────────────────────────────────────
// Board Fundamentals
// ─────────────────────────────────────────────────────────────

/** A 9×9 grid represented as a flat array of 81 numbers (0 = empty) */
export type Board = number[]

/** Cell notes: which numbers the player has pencilled in */
export type Notes = Set<number>[]

/** 0-80 index into the flat board */
export type CellIndex = number

// ─────────────────────────────────────────────────────────────
// Game Modes & Difficulty
// ─────────────────────────────────────────────────────────────

export type GameMode =
  | 'classic'
  | 'killer'
  | 'hyper'
  | 'diagonal'
  | 'mini'
  | 'samurai'
  | 'jigsaw'
  | 'daily'
  | 'endless'

export type Difficulty =
  | 'beginner'
  | 'easy'
  | 'medium'
  | 'hard'
  | 'expert'
  | 'master'

// ─────────────────────────────────────────────────────────────
// Puzzle Data
// ─────────────────────────────────────────────────────────────

export interface Cage {
  id: number
  cells: CellIndex[]
  sum: number
  color?: string
}

export interface Puzzle {
  id: string
  mode: GameMode
  difficulty: Difficulty
  /** Board with givens (0 = empty) */
  givens: Board
  /** Full solution */
  solution: Board
  /** For Killer Sudoku */
  cages?: Cage[]
  /** For Jigsaw Sudoku — region index per cell (0-8) */
  regions?: number[]
  /** For Samurai Sudoku — 5 overlapping 9×9 puzzles */
  grids?: Board[]
  /** For Samurai Sudoku — 5 overlapping 9×9 givens */
  givensGrids?: Board[]
  /** ISO timestamp for daily puzzles */
  date?: string
  /** Estimated completion time in seconds */
  estimatedTime?: number
}

// ─────────────────────────────────────────────────────────────
// Active Game State
// ─────────────────────────────────────────────────────────────

export type CellState =
  | 'given'      // Pre-filled, immutable
  | 'filled'     // Player filled, correct
  | 'error'      // Player filled, wrong
  | 'empty'      // Empty

export type SelectionMode = 'normal' | 'notes'

export interface GameHistory {
  board: Board
  notes: Notes
}

export interface ActiveGame {
  puzzle: Puzzle
  board: Board
  notes: Notes
  selected: CellIndex | null
  selectionMode: SelectionMode
  errors: number
  maxErrors: number          // 0 = unlimited
  hints: number
  elapsedSeconds: number
  isPaused: boolean
  isComplete: boolean
  isFailed: boolean
  startedAt: number          // timestamp ms
  history: GameHistory[]     // for undo
  future: GameHistory[]      // for redo
  combo: number              // consecutive correct placements
  lastCorrectAt: number      // timestamp for combo window
  /** For Samurai Sudoku — active 5 boards, notes, and selected grid index */
  samuraiBoards?: Board[]
  samuraiNotes?: Notes[]
  activeGrid?: number
  resultRecorded?: boolean
}

// ─────────────────────────────────────────────────────────────
// Progression
// ─────────────────────────────────────────────────────────────

export type RankTier =
  | 'novice'
  | 'beginner'
  | 'explorer'
  | 'solver'
  | 'strategist'
  | 'master'
  | 'grandmaster'
  | 'legend'

export interface RankDefinition {
  tier: RankTier
  label: string
  minLevel: number
  maxLevel: number
  color: string
  glowColor: string
  icon: string
}

export interface PlayerProgress {
  xp: number
  level: number
  rank: RankTier
  coins: number
  stars: number
  /** Level → xp thresholds */
  nextLevelXP: number
}

// ─────────────────────────────────────────────────────────────
// Achievements
// ─────────────────────────────────────────────────────────────

export type AchievementCategory =
  | 'beginner'
  | 'speed'
  | 'streak'
  | 'perfection'
  | 'modes'
  | 'progression'
  | 'daily'
  | 'hardcore'

export interface AchievementDefinition {
  id: string
  category: AchievementCategory
  title: string
  description: string
  icon: string
  xpReward: number
  coinReward: number
  /** Check function receives game stats */
  condition: (stats: PlayerStats, progress: PlayerProgress) => boolean
}

export interface AchievementState {
  id: string
  unlocked: boolean
  unlockedAt?: number
}

// ─────────────────────────────────────────────────────────────
// Statistics
// ─────────────────────────────────────────────────────────────

export interface ModeStats {
  gamesPlayed: number
  gamesWon: number
  fastestTime: number        // seconds, 0 = not set
  totalTime: number          // seconds
  hintsUsed: number
  totalMistakes: number
  bestStreak: number
  currentStreak: number
  lastPlayedAt: number
  noHintWins?: number
}

export interface DifficultyStats {
  beginner: ModeStats
  easy: ModeStats
  medium: ModeStats
  hard: ModeStats
  expert: ModeStats
  master: ModeStats
}

export interface PlayerStats {
  totalGamesPlayed: number
  totalGamesWon: number
  totalTimeSpent: number     // seconds
  totalHintsUsed: number
  totalMistakes: number
  longestStreak: number
  currentStreak: number
  perfectGames: number       // no hints, no mistakes
  dailyStreak: number
  lastDailyAt: string        // ISO date
  dailyCompletedDates?: string[]
  byMode: Record<GameMode, ModeStats>
  byDifficulty: DifficultyStats
}

// ─────────────────────────────────────────────────────────────
// Settings
// ─────────────────────────────────────────────────────────────

export type Theme = 'dark' | 'light' | 'cyber'
export type AnimationSpeed = 'slow' | 'normal' | 'fast' | 'off'
export type ColorblindMode = 'none' | 'deuteranopia' | 'protanopia' | 'tritanopia'

export interface Settings {
  theme: Theme
  soundEnabled: boolean
  musicEnabled: boolean
  animationSpeed: AnimationSpeed
  colorblindMode: ColorblindMode
  highlightSameNumbers: boolean
  highlightErrors: boolean
  autoRemoveNotes: boolean
  showTimer: boolean
  vibration: boolean
  language: string
}

// ─────────────────────────────────────────────────────────────
// Daily Challenge
// ─────────────────────────────────────────────────────────────

export interface DailyChallenge {
  date: string               // YYYY-MM-DD
  puzzle: Puzzle
  completed: boolean
  completedAt?: number
  time?: number
  hintsUsed?: number
  mistakes?: number
  score?: number
}

// ─────────────────────────────────────────────────────────────
// Hint System
// ─────────────────────────────────────────────────────────────

export type HintType =
  | 'naked_single'
  | 'hidden_single'
  | 'locked_candidates'
  | 'naked_pair'
  | 'hidden_pair'
  | 'x_wing'
  | 'swordfish'
  | 'direct_value'

export interface Hint {
  type: HintType
  cell: CellIndex
  value: number
  explanation: string
  highlightCells: CellIndex[]
}

// ─────────────────────────────────────────────────────────────
// Navigation
// ─────────────────────────────────────────────────────────────

export type Screen =
  | 'home'
  | 'mode-select'
  | 'difficulty-select'
  | 'game'
  | 'pause'
  | 'completion'
  | 'profile'
  | 'stats'
  | 'achievements'
  | 'settings'
  | 'daily'

// ─────────────────────────────────────────────────────────────
// Audio
// ─────────────────────────────────────────────────────────────

export type SoundEvent =
  | 'click'
  | 'number_place'
  | 'number_correct'
  | 'number_error'
  | 'note_toggle'
  | 'erase'
  | 'hint'
  | 'undo'
  | 'puzzle_complete'
  | 'achievement_unlock'
  | 'level_up'
  | 'combo'
  | 'cell_select'
  | 'pause'

// ─────────────────────────────────────────────────────────────
// Particle Effects
// ─────────────────────────────────────────────────────────────

export interface Particle {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  color: string
  size: number
  life: number
  maxLife: number
}

// ─────────────────────────────────────────────────────────────
// Solving Techniques (for difficulty grading)
// ─────────────────────────────────────────────────────────────

export type SolvingTechnique =
  | 'naked_single'
  | 'hidden_single'
  | 'locked_candidates'
  | 'naked_pair'
  | 'hidden_pair'
  | 'x_wing'
  | 'swordfish'
  | 'coloring'
  | 'advanced_chains'
  | 'brute_force'

export interface TechniqueResult {
  technique: SolvingTechnique
  cell?: CellIndex
  value?: number
  cells?: CellIndex[]
  values?: number[]
  explanation: string
}
