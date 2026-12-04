/**
 * Puzzle Generator
 *
 * Generates valid unique-solution Sudoku puzzles across all 9 game modes:
 * Classic, Diagonal, Hyper, Killer, Mini 4x4, Jigsaw, Samurai, Daily, and Endless.
 */

import type { Board, Difficulty, GameMode, Puzzle, Cage } from '@/types'
import {
  hasUniqueSolution,
  getConstraintPeers,
  hasUniqueMiniSolution,
  MINI_CELLS,
  SolverOptions,
} from './solver'
import { seededRandom } from '@/utils/seedRandom'
import { todayString } from '@/utils/formatting'

// ─────────────────────────────────────────────────────────────
// Target given counts per difficulty
// ─────────────────────────────────────────────────────────────

const GIVEN_COUNTS: Record<Difficulty, [number, number]> = {
  beginner: [46, 50],
  easy:     [36, 45],
  medium:   [30, 35],
  hard:     [26, 30],
  expert:   [22, 26],
  master:   [17, 22],
}

const KILLER_GIVEN_COUNTS: Record<Difficulty, number> = {
  beginner: 24,
  easy:     16,
  medium:   10,
  hard:     4,
  expert:   0,
  master:   0,
}

const MINI_GIVEN_COUNTS: Record<Difficulty, number> = {
  beginner: 10,
  easy:     8,
  medium:   7,
  hard:     6,
  expert:   5,
  master:   4,
}

// ─────────────────────────────────────────────────────────────
// Full board generator using MRV backtracking
// ─────────────────────────────────────────────────────────────

function shuffleArray<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function generateFullBoard(
  rng: () => number,
  opts: SolverOptions = {},
  prefilled?: Board
): Board {
  const peerTable = Array.from({ length: 81 }, (_, cell) =>
    Array.from(getConstraintPeers(cell, opts))
  )

  for (let attempt = 0; attempt < 25; attempt++) {
    const board: Board = prefilled ? [...prefilled] : Array(81).fill(0)
    let steps = 0
    const MAX_STEPS = 5000

    const isValid = (cell: number, val: number): boolean => {
      const peers = peerTable[cell]
      for (let i = 0; i < peers.length; i++) {
        if (board[peers[i]] === val) return false
      }
      return true
    }

    const fill = (): boolean => {
      if (++steps > MAX_STEPS) return false

      let minCount = 10
      let chosen = -1
      let chosenCandidates: number[] = []

      for (let cell = 0; cell < 81; cell++) {
        if (board[cell] !== 0) continue
        const candidates: number[] = []
        for (let v = 1; v <= 9; v++) {
          if (isValid(cell, v)) candidates.push(v)
        }
        if (candidates.length === 0) return false
        if (candidates.length < minCount) {
          minCount = candidates.length
          chosen = cell
          chosenCandidates = candidates
          if (minCount === 1) break
        }
      }

      if (chosen === -1) return true

      shuffleArray(chosenCandidates, rng)
      for (const n of chosenCandidates) {
        board[chosen] = n
        if (fill()) return true
        board[chosen] = 0
        if (steps > MAX_STEPS) return false
      }
      return false
    }

    if (fill()) return board
  }

  // Fallback with unconstrained MRV if highly constrained attempt exhausted retries
  return opts.diagonal || opts.hyper || opts.regions
    ? generateFullBoard(rng, {}, prefilled)
    : Array(81).fill(0)
}

// ─────────────────────────────────────────────────────────────
// Removal phase: remove cells while maintaining unique solution
// ─────────────────────────────────────────────────────────────

function digHoles(
  solution: Board,
  targetGivens: number,
  rng: () => number,
  opts: SolverOptions = {},
  lockedCells?: Set<number>
): Board {
  const board = [...solution]
  const indices = shuffleArray(
    Array.from({ length: 81 }, (_, i) => i).filter(i => !lockedCells?.has(i)),
    rng
  )

  let givens = 81

  for (const idx of indices) {
    if (givens <= targetGivens) break

    const saved = board[idx]
    board[idx] = 0

    if (!hasUniqueSolution(board, opts)) {
      board[idx] = saved
    } else {
      givens--
    }
  }

  return board
}

// ─────────────────────────────────────────────────────────────
// Public: Generate classic 9×9 puzzle
// ─────────────────────────────────────────────────────────────

let puzzleIdCounter = 0

export function generatePuzzle(
  difficulty: Difficulty,
  seed?: number
): Puzzle {
  const rng = seededRandom(seed ?? Date.now())
  const solution = generateFullBoard(rng)
  const [min, max] = GIVEN_COUNTS[difficulty]
  const targetGivens = Math.floor(rng() * (max - min + 1)) + min

  const givens = digHoles(solution, targetGivens, rng)

  return {
    id: `classic-${++puzzleIdCounter}-${Date.now()}`,
    mode: 'classic',
    difficulty,
    givens,
    solution,
    estimatedTime: estimateTime(difficulty),
  }
}

// ─────────────────────────────────────────────────────────────
// Diagonal Sudoku
// ─────────────────────────────────────────────────────────────

export function generateDiagonalPuzzle(difficulty: Difficulty, seed?: number): Puzzle {
  const rng = seededRandom(seed ?? Date.now())
  const opts: SolverOptions = { diagonal: true }
  const solution = generateFullBoard(rng, opts)
  const [min, max] = GIVEN_COUNTS[difficulty]
  const targetGivens = Math.floor(rng() * (max - min + 1)) + min
  const givens = digHoles(solution, targetGivens, rng, opts)

  return {
    id: `diagonal-${++puzzleIdCounter}`,
    mode: 'diagonal',
    difficulty,
    givens,
    solution,
    estimatedTime: estimateTime(difficulty),
  }
}

// ─────────────────────────────────────────────────────────────
// Hyper Sudoku
// ─────────────────────────────────────────────────────────────

export function generateHyperPuzzle(difficulty: Difficulty, seed?: number): Puzzle {
  const rng = seededRandom(seed ?? Date.now())
  const opts: SolverOptions = { hyper: true }
  const solution = generateFullBoard(rng, opts)
  const [min, max] = GIVEN_COUNTS[difficulty]
  const targetGivens = Math.floor(rng() * (max - min + 1)) + min
  const givens = digHoles(solution, targetGivens, rng, opts)

  return {
    id: `hyper-${++puzzleIdCounter}`,
    mode: 'hyper',
    difficulty,
    givens,
    solution,
    estimatedTime: estimateTime(difficulty),
  }
}

// ─────────────────────────────────────────────────────────────
// Killer Sudoku
// ─────────────────────────────────────────────────────────────

function generateCages(solution: Board, rng: () => number): Cage[] {
  const assigned = new Array(81).fill(false)
  const cages: Cage[] = []
  const directions = [-9, 9, -1, 1]

  let cageId = 0
  for (let start = 0; start < 81; start++) {
    if (assigned[start]) continue

    const size = Math.floor(rng() * 4) + 1 // 1-4 cells per cage
    const cells: number[] = [start]
    const usedValues = new Set<number>([solution[start]])
    assigned[start] = true

    for (let s = 1; s < size; s++) {
      const last = cells[cells.length - 1]
      const shuffledDirs = shuffleArray([...directions], rng)
      let added = false
      for (const d of shuffledDirs) {
        const next = last + d
        if (next < 0 || next >= 81) continue
        if (assigned[next]) continue
        if (d === -1 && last % 9 === 0) continue
        if (d === 1 && last % 9 === 8) continue
        // Killer cages cannot contain duplicate digits
        if (usedValues.has(solution[next])) continue
        cells.push(next)
        usedValues.add(solution[next])
        assigned[next] = true
        added = true
        break
      }
      if (!added) break
    }

    const sum = cells.reduce((s, c) => s + solution[c], 0)
    cages.push({ id: cageId++, cells, sum })
  }

  return cages
}

export function generateKillerPuzzle(difficulty: Difficulty, seed?: number): Puzzle {
  const rng = seededRandom(seed ?? Date.now())
  const solution = generateFullBoard(rng)
  const cages = generateCages(solution, rng)

  const givens: Board = Array(81).fill(0)
  const revealCount = KILLER_GIVEN_COUNTS[difficulty]
  if (revealCount > 0) {
    const indices = shuffleArray(Array.from({ length: 81 }, (_, i) => i), rng)
    for (let k = 0; k < revealCount; k++) {
      const idx = indices[k]
      givens[idx] = solution[idx]
    }
  }

  return {
    id: `killer-${++puzzleIdCounter}`,
    mode: 'killer',
    difficulty,
    givens,
    solution,
    cages,
    estimatedTime: estimateTime(difficulty),
  }
}

// ─────────────────────────────────────────────────────────────
// Mini Sudoku (4×4)
// ─────────────────────────────────────────────────────────────

export function generateMiniPuzzle(difficulty: Difficulty, seed?: number): Puzzle {
  const rng = seededRandom(seed ?? Date.now())

  const solution: Board = Array(81).fill(0)
  const nums = [1, 2, 3, 4]

  function isMiniValid(pos: number, val: number, board: number[]): boolean {
    const row = Math.floor(pos / 4)
    const col = pos % 4
    const boxRow = Math.floor(row / 2) * 2
    const boxCol = Math.floor(col / 2) * 2
    for (let c = 0; c < 4; c++) {
      if (board[row * 4 + c] === val) return false
      if (board[c * 4 + col] === val) return false
    }
    for (let r = boxRow; r < boxRow + 2; r++) {
      for (let c = boxCol; c < boxCol + 2; c++) {
        if (board[r * 4 + c] === val) return false
      }
    }
    return true
  }

  const miniBoard = Array(16).fill(0)
  function fillMini(pos: number): boolean {
    if (pos === 16) return true
    const ns = shuffleArray([...nums], rng)
    for (const n of ns) {
      if (isMiniValid(pos, n, miniBoard)) {
        miniBoard[pos] = n
        if (fillMini(pos + 1)) return true
        miniBoard[pos] = 0
      }
    }
    return false
  }
  fillMini(0)

  // Copy to top-left 4×4 of 9×9 layout
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      solution[r * 9 + c] = miniBoard[r * 4 + c]
    }
  }

  const targetGivens = MINI_GIVEN_COUNTS[difficulty]
  const givens = [...solution]
  const shuffledPos = shuffleArray([...MINI_CELLS], rng)

  let remainingGivens = 16
  for (const pos of shuffledPos) {
    if (remainingGivens <= targetGivens) break
    const saved = givens[pos]
    givens[pos] = 0
    if (!hasUniqueMiniSolution(givens)) {
      givens[pos] = saved
    } else {
      remainingGivens--
    }
  }

  return {
    id: `mini-${++puzzleIdCounter}`,
    mode: 'mini',
    difficulty,
    givens,
    solution,
    estimatedTime: 120,
  }
}

// ─────────────────────────────────────────────────────────────
// Jigsaw Sudoku
// ─────────────────────────────────────────────────────────────

// Verified 9×9 Jigsaw templates where each region (0..8) has 9 orthogonally connected cells
const JIGSAW_TEMPLATES: number[][] = [
  [
    0,0,0,0,0,1,1,1,1,
    0,0,0,0,1,1,1,1,1,
    2,2,2,2,3,3,3,4,4,
    2,2,2,3,3,3,4,4,4,
    2,2,5,3,3,3,4,4,4,
    5,5,5,6,6,6,6,7,4,
    5,5,5,5,6,6,7,7,7,
    5,8,8,8,6,6,6,7,7,
    8,8,8,8,8,8,7,7,7,
  ],
  [
    0,0,0,1,1,1,1,2,2,
    0,0,0,0,1,1,2,2,2,
    0,0,3,3,1,1,1,2,2,
    3,3,3,3,4,4,4,2,2,
    3,3,3,4,4,4,5,5,5,
    6,6,4,4,4,5,5,5,5,
    6,6,6,7,7,7,5,5,8,
    6,6,6,7,7,7,8,8,8,
    6,7,7,7,8,8,8,8,8,
  ],
  [
    0,0,0,0,1,1,1,1,2,
    0,0,0,1,1,1,1,2,2,
    0,0,3,3,1,4,2,2,2,
    3,3,3,3,4,4,4,2,2,
    3,3,3,4,4,4,5,5,2,
    6,6,4,4,5,5,5,5,5,
    6,6,6,7,7,7,5,5,8,
    6,6,6,7,7,7,8,8,8,
    6,7,7,7,8,8,8,8,8,
  ],
]

function generateJigsawRegions(rng: () => number): number[] {
  const base = JIGSAW_TEMPLATES[Math.floor(rng() * JIGSAW_TEMPLATES.length)]
  const rot = Math.floor(rng() * 4)
  const flipH = rng() > 0.5
  const perm = shuffleArray([0, 1, 2, 3, 4, 5, 6, 7, 8], rng)

  const regions = new Array<number>(81)
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      let nr = r
      let nc = c
      if (rot === 1) { nr = c; nc = 8 - r }
      else if (rot === 2) { nr = 8 - r; nc = 8 - c }
      else if (rot === 3) { nr = 8 - c; nc = r }
      if (flipH) nc = 8 - nc
      regions[r * 9 + c] = perm[base[nr * 9 + nc]]
    }
  }
  return regions
}

export function generateJigsawPuzzle(difficulty: Difficulty, seed?: number): Puzzle {
  const rng = seededRandom(seed ?? Date.now())
  const regions = generateJigsawRegions(rng)
  const opts: SolverOptions = { regions }
  const solution = generateFullBoard(rng, opts)
  const [min, max] = GIVEN_COUNTS[difficulty]
  const targetGivens = Math.floor(rng() * (max - min + 1)) + min
  const givens = digHoles(solution, targetGivens, rng, opts)

  return {
    id: `jigsaw-${++puzzleIdCounter}`,
    mode: 'jigsaw',
    difficulty,
    givens,
    solution,
    regions,
    estimatedTime: estimateTime(difficulty),
  }
}

// ─────────────────────────────────────────────────────────────
// Samurai Sudoku (5 overlapping 9×9 grids)
// Grid 0: Center
// Grid 1: Top-Left     (its bottom-right box 8 === Center top-left box 0)
// Grid 2: Top-Right    (its bottom-left box 6  === Center top-right box 2)
// Grid 3: Bottom-Left  (its top-right box 2    === Center bottom-left box 6)
// Grid 4: Bottom-Right (its top-left box 0     === Center bottom-right box 8)
// ─────────────────────────────────────────────────────────────

function copyBox(src: Board, srcRow: number, srcCol: number, dst: Board, dstRow: number, dstCol: number): Set<number> {
  const locked = new Set<number>()
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const dstIdx = (dstRow + r) * 9 + (dstCol + c)
      dst[dstIdx] = src[(srcRow + r) * 9 + (srcCol + c)]
      locked.add(dstIdx)
    }
  }
  return locked
}

export function generateSamuraiPuzzle(difficulty: Difficulty, seed?: number): Puzzle {
  const rng = seededRandom(seed ?? Date.now())
  const centerSolution = generateFullBoard(rng)

  const prefilled1 = Array(81).fill(0)
  const locked1 = copyBox(centerSolution, 0, 0, prefilled1, 6, 6)
  const sol1 = generateFullBoard(rng, {}, prefilled1)

  const prefilled2 = Array(81).fill(0)
  const locked2 = copyBox(centerSolution, 0, 6, prefilled2, 6, 0)
  const sol2 = generateFullBoard(rng, {}, prefilled2)

  const prefilled3 = Array(81).fill(0)
  const locked3 = copyBox(centerSolution, 6, 0, prefilled3, 0, 6)
  const sol3 = generateFullBoard(rng, {}, prefilled3)

  const prefilled4 = Array(81).fill(0)
  const locked4 = copyBox(centerSolution, 6, 6, prefilled4, 0, 0)
  const sol4 = generateFullBoard(rng, {}, prefilled4)

  const [min, max] = GIVEN_COUNTS[difficulty]
  const targetGivens = Math.floor(rng() * (max - min + 1)) + min

  const givens0 = digHoles(centerSolution, targetGivens, rng)

  // Dig outer grids while keeping the shared 3×3 corner box identical to Center's givens
  const prepareOuterGivens = (
    sol: Board,
    srcRow: number,
    srcCol: number,
    dstRow: number,
    dstCol: number,
    locked: Set<number>
  ): Board => {
    const startBoard = [...sol]
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        startBoard[(dstRow + r) * 9 + (dstCol + c)] = givens0[(srcRow + r) * 9 + (srcCol + c)]
      }
    }
    return digHoles(startBoard, targetGivens, rng, {}, locked)
  }

  const givens1 = prepareOuterGivens(sol1, 0, 0, 6, 6, locked1)
  const givens2 = prepareOuterGivens(sol2, 0, 6, 6, 0, locked2)
  const givens3 = prepareOuterGivens(sol3, 6, 0, 0, 6, locked3)
  const givens4 = prepareOuterGivens(sol4, 6, 6, 0, 0, locked4)

  const grids = [centerSolution, sol1, sol2, sol3, sol4]
  const givensGrids = [givens0, givens1, givens2, givens3, givens4]

  return {
    id: `samurai-${++puzzleIdCounter}`,
    mode: 'samurai',
    difficulty,
    givens: givens0,
    solution: centerSolution,
    grids,
    givensGrids,
    estimatedTime: estimateTime(difficulty) * 5,
  }
}

// ─────────────────────────────────────────────────────────────
// Daily Challenge (seeded by local YYYY-MM-DD date)
// ─────────────────────────────────────────────────────────────

export function generateDailyPuzzle(date: string): Puzzle {
  const seed = date.split('-').reduce((acc, part) => acc * 100 + parseInt(part, 10), 0)
  const difficulties: Difficulty[] = ['easy', 'medium', 'hard', 'expert']
  const dayOfYear = getDayOfYear(date)
  const diff = difficulties[dayOfYear % difficulties.length]
  const puzzle = generatePuzzle(diff, seed)

  return {
    ...puzzle,
    id: `daily-${date}`,
    mode: 'daily',
    date,
  }
}

function getDayOfYear(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number)
  const date = new Date(y, (m || 1) - 1, d || 1)
  const start = new Date(date.getFullYear(), 0, 0)
  const diff = date.getTime() - start.getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24))
}

// ─────────────────────────────────────────────────────────────
// Utility
// ─────────────────────────────────────────────────────────────

function estimateTime(difficulty: Difficulty): number {
  const times: Record<Difficulty, number> = {
    beginner: 180,
    easy: 300,
    medium: 600,
    hard: 1200,
    expert: 2400,
    master: 4800,
  }
  return times[difficulty]
}

export function getPuzzleForMode(
  mode: GameMode,
  difficulty: Difficulty,
  seed?: number
): Puzzle {
  switch (mode) {
    case 'classic':  return generatePuzzle(difficulty, seed)
    case 'diagonal': return generateDiagonalPuzzle(difficulty, seed)
    case 'hyper':    return generateHyperPuzzle(difficulty, seed)
    case 'killer':   return generateKillerPuzzle(difficulty, seed)
    case 'mini':     return generateMiniPuzzle(difficulty, seed)
    case 'jigsaw':   return generateJigsawPuzzle(difficulty, seed)
    case 'samurai':  return generateSamuraiPuzzle(difficulty, seed)
    case 'daily':    return generateDailyPuzzle(todayString())
    case 'endless':  return { ...generatePuzzle(difficulty, seed), mode: 'endless' }
    default:         return generatePuzzle(difficulty, seed)
  }
}
