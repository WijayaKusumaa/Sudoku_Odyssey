/**
 * Solving Techniques
 *
 * Used to classify puzzle difficulty by which techniques are
 * required to solve without guessing.
 */

import type { Board, TechniqueResult, SolvingTechnique } from '@/types'
import { computeCandidates, rowCells, colCells, boxCells, DIAG_MAIN, DIAG_ANTI } from './solver'
import type { SolverOptions } from './solver'

// ─────────────────────────────────────────────────────────────
// Naked Single: a cell has exactly one candidate
// ─────────────────────────────────────────────────────────────

export function findNakedSingle(
  board: Board,
  candidates: Set<number>[]
): TechniqueResult | null {
  for (let cell = 0; cell < 81; cell++) {
    if (board[cell] !== 0) continue
    if (candidates[cell].size === 1) {
      const value = [...candidates[cell]][0]
      return {
        technique: 'naked_single',
        cell,
        value,
        explanation: `Cell ${cell} has only one possible value: ${value}`,
      }
    }
  }
  return null
}

// ─────────────────────────────────────────────────────────────
// Hidden Single: a value appears in only one cell of a region
// ─────────────────────────────────────────────────────────────

export function findHiddenSingle(
  board: Board,
  candidates: Set<number>[],
  opts: SolverOptions = {}
): TechniqueResult | null {
  const allRegions: number[][] = [
    ...Array.from({ length: 9 }, (_, r) => rowCells(r)),
    ...Array.from({ length: 9 }, (_, c) => colCells(c)),
    ...Array.from({ length: 9 }, (_, b) => boxCells(b)),
  ]

  if (opts.diagonal) {
    allRegions.push(DIAG_MAIN, DIAG_ANTI)
  }

  for (const region of allRegions) {
    for (let v = 1; v <= 9; v++) {
      const possible = region.filter(c => board[c] === 0 && candidates[c].has(v))
      if (possible.length === 1) {
        const cell = possible[0]
        return {
          technique: 'hidden_single',
          cell,
          value: v,
          cells: region,
          explanation: `In this region, ${v} can only go in cell ${cell}`,
        }
      }
    }
  }
  return null
}

// ─────────────────────────────────────────────────────────────
// Naked Pair: two cells in a region share exactly two candidates
// ─────────────────────────────────────────────────────────────

export function findNakedPair(
  board: Board,
  candidates: Set<number>[]
): TechniqueResult | null {
  const allRegions: number[][] = [
    ...Array.from({ length: 9 }, (_, r) => rowCells(r)),
    ...Array.from({ length: 9 }, (_, c) => colCells(c)),
    ...Array.from({ length: 9 }, (_, b) => boxCells(b)),
  ]

  for (const region of allRegions) {
    const pairs = region.filter(c => board[c] === 0 && candidates[c].size === 2)
    for (let i = 0; i < pairs.length - 1; i++) {
      for (let j = i + 1; j < pairs.length; j++) {
        const a = pairs[i], b = pairs[j]
        const setA = [...candidates[a]].sort().join(',')
        const setB = [...candidates[b]].sort().join(',')
        if (setA === setB) {
          const pairValues = [...candidates[a]]
          // Check if we can eliminate from other cells in region
          const canEliminate = region.some(
            c => c !== a && c !== b && board[c] === 0 &&
              pairValues.some(v => candidates[c].has(v))
          )
          if (canEliminate) {
            return {
              technique: 'naked_pair',
              cells: [a, b],
              values: pairValues,
              explanation: `Cells ${a} and ${b} form a naked pair with values ${pairValues.join(',')}`,
            }
          }
        }
      }
    }
  }
  return null
}

// ─────────────────────────────────────────────────────────────
// Hidden Pair: two values appear only in same two cells of region
// ─────────────────────────────────────────────────────────────

export function findHiddenPair(
  board: Board,
  candidates: Set<number>[]
): TechniqueResult | null {
  const allRegions: number[][] = [
    ...Array.from({ length: 9 }, (_, r) => rowCells(r)),
    ...Array.from({ length: 9 }, (_, c) => colCells(c)),
    ...Array.from({ length: 9 }, (_, b) => boxCells(b)),
  ]

  for (const region of allRegions) {
    const emptyCells = region.filter(c => board[c] === 0)
    for (let v1 = 1; v1 <= 8; v1++) {
      for (let v2 = v1 + 1; v2 <= 9; v2++) {
        const cells1 = emptyCells.filter(c => candidates[c].has(v1))
        const cells2 = emptyCells.filter(c => candidates[c].has(v2))
        if (cells1.length === 2 && cells2.length === 2) {
          const a = cells1[0], b = cells1[1]
          if (cells2[0] === a && cells2[1] === b) {
            // Check if either cell has extra candidates to eliminate
            if (candidates[a].size > 2 || candidates[b].size > 2) {
              return {
                technique: 'hidden_pair',
                cells: [a, b],
                values: [v1, v2],
                explanation: `Values ${v1} and ${v2} form a hidden pair in cells ${a} and ${b}`,
              }
            }
          }
        }
      }
    }
  }
  return null
}

// ─────────────────────────────────────────────────────────────
// Locked Candidates (Pointing/Claiming)
// ─────────────────────────────────────────────────────────────

export function findLockedCandidates(
  board: Board,
  candidates: Set<number>[]
): TechniqueResult | null {
  // For each box, check if a value is locked to a row or column
  for (let box = 0; box < 9; box++) {
    const cells = boxCells(box).filter(c => board[c] === 0)
    for (let v = 1; v <= 9; v++) {
      const possible = cells.filter(c => candidates[c].has(v))
      if (possible.length < 2) continue

      const rows = new Set(possible.map(c => Math.floor(c / 9)))
      const cols = new Set(possible.map(c => c % 9))

      if (rows.size === 1) {
        const row = [...rows][0]
        const rowCellsAll = rowCells(row).filter(c => !cells.includes(c) && board[c] === 0)
        const canElim = rowCellsAll.some(c => candidates[c].has(v))
        if (canElim) {
          return {
            technique: 'locked_candidates',
            cells: possible,
            values: [v],
            explanation: `In box ${box}, ${v} is locked to row ${row} — can eliminate from rest of row`,
          }
        }
      }

      if (cols.size === 1) {
        const col = [...cols][0]
        const colCellsAll = colCells(col).filter(c => !cells.includes(c) && board[c] === 0)
        const canElim = colCellsAll.some(c => candidates[c].has(v))
        if (canElim) {
          return {
            technique: 'locked_candidates',
            cells: possible,
            values: [v],
            explanation: `In box ${box}, ${v} is locked to column ${col} — can eliminate from rest of column`,
          }
        }
      }
    }
  }
  return null
}

// ─────────────────────────────────────────────────────────────
// X-Wing: value appears in exactly two cells in two rows/columns
// and they form a rectangle
// ─────────────────────────────────────────────────────────────

export function findXWing(
  board: Board,
  candidates: Set<number>[]
): TechniqueResult | null {
  for (let v = 1; v <= 9; v++) {
    // Row-based X-Wing
    const rowPossible: { row: number; cols: number[] }[] = []
    for (let r = 0; r < 9; r++) {
      const cols = rowCells(r).filter(c => board[c] === 0 && candidates[c].has(v)).map(c => c % 9)
      if (cols.length === 2) rowPossible.push({ row: r, cols })
    }
    for (let i = 0; i < rowPossible.length - 1; i++) {
      for (let j = i + 1; j < rowPossible.length; j++) {
        const a = rowPossible[i], b = rowPossible[j]
        if (a.cols[0] === b.cols[0] && a.cols[1] === b.cols[1]) {
          // Check if elimination is possible in those columns
          const col0 = colCells(a.cols[0]).filter(c =>
            Math.floor(c/9) !== a.row && Math.floor(c/9) !== b.row &&
            board[c] === 0 && candidates[c].has(v)
          )
          const col1 = colCells(a.cols[1]).filter(c =>
            Math.floor(c/9) !== a.row && Math.floor(c/9) !== b.row &&
            board[c] === 0 && candidates[c].has(v)
          )
          if (col0.length > 0 || col1.length > 0) {
            return {
              technique: 'x_wing',
              values: [v],
              cells: [
                a.row * 9 + a.cols[0], a.row * 9 + a.cols[1],
                b.row * 9 + b.cols[0], b.row * 9 + b.cols[1],
              ],
              explanation: `X-Wing on ${v} in rows ${a.row} and ${b.row}, columns ${a.cols.join(',')}`,
            }
          }
        }
      }
    }
  }
  return null
}

// ─────────────────────────────────────────────────────────────
// Technique Classifier — run all techniques in order
// ─────────────────────────────────────────────────────────────

export function findNextTechnique(
  board: Board,
  opts: SolverOptions = {}
): TechniqueResult | null {
  const candidates = computeCandidates(board, opts)

  return (
    findNakedSingle(board, candidates) ??
    findHiddenSingle(board, candidates, opts) ??
    findLockedCandidates(board, candidates) ??
    findNakedPair(board, candidates) ??
    findHiddenPair(board, candidates) ??
    findXWing(board, candidates) ??
    null
  )
}

/** Grade which techniques are needed to solve the puzzle.
 *  Returns the hardest technique required. */
export function gradeDifficulty(
  initialBoard: Board,
  solution: Board,
  opts: SolverOptions = {}
): { techniques: Set<SolvingTechnique>; hardest: SolvingTechnique } {
  const board = [...initialBoard]
  const used = new Set<SolvingTechnique>()

  let progress = true
  while (progress) {
    progress = false
    const result = findNextTechnique(board, opts)
    if (result && result.cell !== undefined && result.value !== undefined) {
      board[result.cell] = result.value
      used.add(result.technique as SolvingTechnique)
      progress = true
    } else {
      // Check if board is complete; if not, brute force is needed
      const isEmpty = board.some(v => v === 0)
      if (isEmpty) {
        used.add('brute_force')
        // Fill in the rest from solution to continue analysis
        for (let c = 0; c < 81; c++) {
          if (board[c] === 0) { board[c] = solution[c]; progress = true; break }
        }
      }
    }
  }

  const order: SolvingTechnique[] = [
    'naked_single', 'hidden_single', 'locked_candidates',
    'naked_pair', 'hidden_pair', 'x_wing', 'swordfish',
    'coloring', 'advanced_chains', 'brute_force',
  ]

  let hardest: SolvingTechnique = 'naked_single'
  for (const t of order) {
    if (used.has(t)) hardest = t
  }

  return { techniques: used, hardest }
}
