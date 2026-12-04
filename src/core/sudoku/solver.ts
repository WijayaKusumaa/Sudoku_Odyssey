/**
 * Sudoku Solver
 *
 * Implements backtracking with constraint propagation.
 * Supports:
 *  - Standard 9×9 Sudoku
 *  - Diagonal constraint
 *  - Hyper regions
 *  - Jigsaw custom regions
 *  - Killer cage sums
 */

import type { Board, Cage, Puzzle } from '@/types'

// ─────────────────────────────────────────────────────────────
// Region helpers
// ─────────────────────────────────────────────────────────────

export function rowOf(cell: number): number { return Math.floor(cell / 9) }
export function colOf(cell: number): number { return cell % 9 }
export function boxOf(cell: number): number {
  return Math.floor(rowOf(cell) / 3) * 3 + Math.floor(colOf(cell) / 3)
}

export function rowCells(row: number): number[] {
  return Array.from({ length: 9 }, (_, c) => row * 9 + c)
}
export function colCells(col: number): number[] {
  return Array.from({ length: 9 }, (_, r) => r * 9 + col)
}
export function boxCells(box: number): number[] {
  const br = Math.floor(box / 3) * 3
  const bc = (box % 3) * 3
  const cells: number[] = []
  for (let r = br; r < br + 3; r++)
    for (let c = bc; c < bc + 3; c++)
      cells.push(r * 9 + c)
  return cells
}

/** Main diagonal: top-left to bottom-right */
export const DIAG_MAIN: number[] = Array.from({ length: 9 }, (_, i) => i * 9 + i)
/** Anti diagonal: top-right to bottom-left */
export const DIAG_ANTI: number[] = Array.from({ length: 9 }, (_, i) => i * 9 + (8 - i))

/** Hyper Sudoku extra 3×3 regions */
export const HYPER_REGIONS: number[][] = [
  // Top-left inner box
  [10,11,12,19,20,21,28,29,30],
  // Top-right inner box
  [14,15,16,23,24,25,32,33,34],
  // Bottom-left inner box
  [46,47,48,55,56,57,64,65,66],
  // Bottom-right inner box
  [50,51,52,59,60,61,68,69,70],
]

// ─────────────────────────────────────────────────────────────
// Candidate sets
// ─────────────────────────────────────────────────────────────

export interface SolverOptions {
  diagonal?: boolean
  hyper?: boolean
  regions?: number[]        // Jigsaw: region index per cell
  cages?: Cage[]
}

export function getSolverOptionsForPuzzle(puzzle: Puzzle): SolverOptions {
  return {
    diagonal: puzzle.mode === 'diagonal',
    hyper: puzzle.mode === 'hyper',
    regions: puzzle.regions,
    cages: puzzle.cages,
  }
}

export function getConstraintPeers(cell: number, opts: SolverOptions = {}): Set<number> {
  const peers = new Set<number>()
  rowCells(rowOf(cell)).forEach(c => c !== cell && peers.add(c))
  colCells(colOf(cell)).forEach(c => c !== cell && peers.add(c))

  if (opts.regions) {
    const myRegion = opts.regions[cell]
    for (let c = 0; c < 81; c++) {
      if (c !== cell && opts.regions[c] === myRegion) peers.add(c)
    }
  } else {
    boxCells(boxOf(cell)).forEach(c => c !== cell && peers.add(c))
  }

  if (opts.diagonal) {
    if (DIAG_MAIN.includes(cell)) DIAG_MAIN.forEach(c => c !== cell && peers.add(c))
    if (DIAG_ANTI.includes(cell)) DIAG_ANTI.forEach(c => c !== cell && peers.add(c))
  }

  if (opts.hyper) {
    for (const region of HYPER_REGIONS) {
      if (region.includes(cell)) region.forEach(c => c !== cell && peers.add(c))
    }
  }

  return peers
}

export function computeCandidates(board: Board, opts: SolverOptions = {}): Set<number>[] {
  const candidates: Set<number>[] = Array.from({ length: 81 }, () => new Set())

  for (let cell = 0; cell < 81; cell++) {
    if (board[cell] !== 0) continue

    const used = new Set<number>()
    const peers = getConstraintPeers(cell, opts)
    peers.forEach(p => { if (board[p] !== 0) used.add(board[p]) })

    for (let v = 1; v <= 9; v++) {
      if (!used.has(v)) candidates[cell].add(v)
    }
  }

  // Killer cage constraint: remove duplicate digits and values outside valid sum bounds
  if (opts.cages) {
    for (const cage of opts.cages) {
      const filledValues = new Set<number>()
      let filledSum = 0
      const emptyCells: number[] = []
      for (const c of cage.cells) {
        if (board[c] !== 0) {
          filledSum += board[c]
          filledValues.add(board[c])
        } else {
          emptyCells.push(c)
        }
      }
      const remaining = cage.sum - filledSum

      for (const cell of emptyCells) {
        for (const v of [...candidates[cell]]) {
          if (filledValues.has(v)) {
            candidates[cell].delete(v)
            continue
          }
          // Value alone can't exceed remaining
          if (v > remaining) candidates[cell].delete(v)
          // Minimum fill for other cells is 1 each
          const minOthers = emptyCells.length - 1
          if (v + minOthers > remaining) candidates[cell].delete(v)
          // Max fill for other cells is 9 each
          const maxOthers = (emptyCells.length - 1) * 9
          if (v + maxOthers < remaining) candidates[cell].delete(v)
        }
      }
    }
  }

  return candidates
}

// ─────────────────────────────────────────────────────────────
// Backtracking Solver
// ─────────────────────────────────────────────────────────────

export interface SolveResult {
  solved: boolean
  board: Board
  solutions: number   // capped at 2 to detect uniqueness
}

export function solve(
  board: Board,
  opts: SolverOptions = {},
  maxSolutions = 2
): SolveResult {
  const b = [...board]
  let solutions = 0
  let lastSolution: Board = []
  const peerTable = Array.from({ length: 81 }, (_, cell) =>
    Array.from(getConstraintPeers(cell, opts))
  )

  function isValid(cell: number, val: number): boolean {
    const peers = peerTable[cell]
    for (let i = 0; i < peers.length; i++) {
      if (b[peers[i]] === val) return false
    }

    // Killer: validate unique digits and cage sum
    if (opts.cages) {
      for (const cage of opts.cages) {
        if (!cage.cells.includes(cell)) continue
        let tempSum = 0
        let allFilled = true
        for (const c of cage.cells) {
          if (c !== cell && b[c] === val) return false
          const v = c === cell ? val : b[c]
          if (v === 0) allFilled = false
          tempSum += v
        }
        if (allFilled && tempSum !== cage.sum) return false
        if (!allFilled && tempSum >= cage.sum) return false
      }
    }

    return true
  }

  function bt(): void {
    if (solutions >= maxSolutions) return

    // Find the cell with fewest candidates (MRV heuristic)
    let minCandidates = 10
    let chosen = -1
    for (let i = 0; i < 81; i++) {
      if (b[i] !== 0) continue
      let count = 0
      for (let v = 1; v <= 9; v++) {
        if (isValid(i, v)) count++
      }
      if (count === 0) return  // dead end
      if (count < minCandidates) {
        minCandidates = count
        chosen = i
      }
    }

    if (chosen === -1) {
      // All cells filled
      solutions++
      lastSolution = [...b]
      return
    }

    for (let v = 1; v <= 9; v++) {
      if (!isValid(chosen, v)) continue
      b[chosen] = v
      bt()
      if (solutions >= maxSolutions) { b[chosen] = v; return }
      b[chosen] = 0
    }
  }

  bt()

  return {
    solved: solutions > 0,
    board: lastSolution.length ? lastSolution : [...board],
    solutions,
  }
}

/** Quick check: does this board have exactly one solution? */
export function hasUniqueSolution(board: Board, opts: SolverOptions = {}): boolean {
  const result = solve(board, opts, 2)
  return result.solutions === 1
}

/** Validate a complete board */
export function validateBoard(board: Board, opts: SolverOptions = {}): boolean {
  for (let cell = 0; cell < 81; cell++) {
    if (board[cell] === 0) return false
    const peers = getConstraintPeers(cell, opts)
    for (const p of peers) {
      if (board[p] === board[cell]) return false
    }
  }
  if (opts.cages) {
    for (const cage of opts.cages) {
      const sum = cage.cells.reduce((s, c) => s + board[c], 0)
      if (sum !== cage.sum) return false
    }
  }
  return true
}

/** Check a single cell placement against constraints */
export function isPlacementValid(
  board: Board,
  cell: number,
  value: number,
  opts: SolverOptions = {}
): boolean {
  const peers = getConstraintPeers(cell, opts)
  for (const p of peers) {
    if (board[p] === value) return false
  }
  return true
}

// ─────────────────────────────────────────────────────────────
// Mini 4×4 Sudoku helpers (top-left 4×4 inside 9×9 flat array)
// ─────────────────────────────────────────────────────────────

export const MINI_CELLS: number[] = Array.from(
  { length: 16 },
  (_, i) => Math.floor(i / 4) * 9 + (i % 4)
)

export function getMiniPeers(cell: number): Set<number> {
  const peers = new Set<number>()
  const row = Math.floor(cell / 9)
  const col = cell % 9
  if (row >= 4 || col >= 4) return peers

  const boxRow = Math.floor(row / 2) * 2
  const boxCol = Math.floor(col / 2) * 2

  for (let i = 0; i < 4; i++) {
    const rPeer = row * 9 + i
    const cPeer = i * 9 + col
    if (rPeer !== cell) peers.add(rPeer)
    if (cPeer !== cell) peers.add(cPeer)
  }

  for (let r = boxRow; r < boxRow + 2; r++) {
    for (let c = boxCol; c < boxCol + 2; c++) {
      const bPeer = r * 9 + c
      if (bPeer !== cell) peers.add(bPeer)
    }
  }

  return peers
}

export function isMiniPlacementValid(board: Board, cell: number, val: number): boolean {
  for (const p of getMiniPeers(cell)) {
    if (board[p] === val) return false
  }
  return true
}

export function hasUniqueMiniSolution(board: Board): boolean {
  const b = [...board]
  let solutions = 0

  function bt(): void {
    if (solutions >= 2) return
    let chosen = -1
    for (const cell of MINI_CELLS) {
      if (b[cell] === 0) {
        chosen = cell
        break
      }
    }
    if (chosen === -1) {
      solutions++
      return
    }
    for (let v = 1; v <= 4; v++) {
      if (!isMiniPlacementValid(b, chosen, v)) continue
      b[chosen] = v
      bt()
      b[chosen] = 0
      if (solutions >= 2) return
    }
  }

  bt()
  return solutions === 1
}
