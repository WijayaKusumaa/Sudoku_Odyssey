import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type {
  ActiveGame, Puzzle, Board, Notes, CellIndex,
  SelectionMode, GameHistory
} from '@/types'
import {
  isPlacementValid,
  getConstraintPeers,
  getSolverOptionsForPuzzle,
  MINI_CELLS,
  getMiniPeers,
  isMiniPlacementValid,
} from '@/core/sudoku/solver'
import { findNextTechnique } from '@/core/sudoku/techniques'
import { useSettingsStore } from './settingsStore'

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

function emptyNotes(): Notes {
  return Array.from({ length: 81 }, () => new Set<number>())
}

function cloneNotes(notes: Notes): Notes {
  return notes.map(s => new Set(s))
}

function snapshot(board: Board, notes: Notes): GameHistory {
  return {
    board: [...board],
    notes: cloneNotes(notes),
  }
}

function reviveNoteSet(raw: unknown): Set<number> {
  if (raw instanceof Set) return new Set(raw)
  if (Array.isArray(raw)) return new Set(raw.filter((n): n is number => typeof n === 'number'))
  return new Set<number>()
}

function reviveNotesArray(raw: unknown): Notes {
  if (!Array.isArray(raw)) return emptyNotes()
  const result = emptyNotes()
  for (let i = 0; i < Math.min(81, raw.length); i++) {
    result[i] = reviveNoteSet(raw[i])
  }
  return result
}

// Samurai overlap mappings between Center (grid 0) and outer grids (1..4)
interface SamuraiOverlapPair {
  gridA: number
  cellA: number
  gridB: number
  cellB: number
}

const SAMURAI_OVERLAPS: SamuraiOverlapPair[] = (() => {
  const pairs: SamuraiOverlapPair[] = []
  const configs: Array<{ outerGrid: number; cRow: number; cCol: number; oRow: number; oCol: number }> = [
    { outerGrid: 1, cRow: 0, cCol: 0, oRow: 6, oCol: 6 },
    { outerGrid: 2, cRow: 0, cCol: 6, oRow: 6, oCol: 0 },
    { outerGrid: 3, cRow: 6, cCol: 0, oRow: 0, oCol: 6 },
    { outerGrid: 4, cRow: 6, cCol: 6, oRow: 0, oCol: 0 },
  ]
  for (const cfg of configs) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        pairs.push({
          gridA: 0,
          cellA: (cfg.cRow + r) * 9 + (cfg.cCol + c),
          gridB: cfg.outerGrid,
          cellB: (cfg.oRow + r) * 9 + (cfg.oCol + c),
        })
      }
    }
  }
  return pairs
})()

export function getSamuraiOverlapCells(gridIndex: number): Set<number> {
  const cells = new Set<number>()
  for (const pair of SAMURAI_OVERLAPS) {
    if (pair.gridA === gridIndex) cells.add(pair.cellA)
    if (pair.gridB === gridIndex) cells.add(pair.cellB)
  }
  return cells
}

function syncSamuraiCell(
  samuraiBoards: Board[],
  samuraiNotes: Notes[],
  sourceGrid: number,
  sourceCell: number
): void {
  const val = samuraiBoards[sourceGrid][sourceCell]
  const noteCopy = new Set(samuraiNotes[sourceGrid][sourceCell])
  for (const pair of SAMURAI_OVERLAPS) {
    if (pair.gridA === sourceGrid && pair.cellA === sourceCell) {
      samuraiBoards[pair.gridB][pair.cellB] = val
      samuraiNotes[pair.gridB][pair.cellB] = new Set(noteCopy)
    } else if (pair.gridB === sourceGrid && pair.cellB === sourceCell) {
      samuraiBoards[pair.gridA][pair.cellA] = val
      samuraiNotes[pair.gridA][pair.cellA] = new Set(noteCopy)
    }
  }
}

function syncSamuraiAllOverlaps(
  samuraiBoards: Board[],
  samuraiNotes: Notes[],
  sourceGrid: number
): void {
  for (const pair of SAMURAI_OVERLAPS) {
    if (pair.gridA === sourceGrid) {
      samuraiBoards[pair.gridB][pair.cellB] = samuraiBoards[sourceGrid][pair.cellA]
      samuraiNotes[pair.gridB][pair.cellB] = new Set(samuraiNotes[sourceGrid][pair.cellA])
    } else if (pair.gridB === sourceGrid) {
      samuraiBoards[pair.gridA][pair.cellA] = samuraiBoards[sourceGrid][pair.cellB]
      samuraiNotes[pair.gridA][pair.cellA] = new Set(samuraiNotes[sourceGrid][pair.cellB])
    }
  }
}

function checkBoardComplete(board: Board, puzzle: Puzzle, samuraiBoards?: Board[]): boolean {
  if (puzzle.mode === 'samurai' && puzzle.grids && samuraiBoards) {
    return puzzle.grids.every((sol, gIdx) =>
      sol.every((v, cIdx) => samuraiBoards[gIdx]?.[cIdx] === v)
    )
  }
  if (puzzle.mode === 'mini') {
    return MINI_CELLS.every(idx => board[idx] === puzzle.solution[idx])
  }
  return board.every((v, i) => v === puzzle.solution[i])
}

// ─────────────────────────────────────────────────────────────
// Persist JSON serialization (revives Set<number> safely)
// ─────────────────────────────────────────────────────────────

const gameStorage = createJSONStorage(() => localStorage, {
  replacer: (_key, value) => (value instanceof Set ? Array.from(value) : value),
  reviver: (_key, value) => value,
})

function reviveActiveGame(raw: ActiveGame | null): ActiveGame | null {
  if (!raw || !raw.puzzle) return null
  return {
    ...raw,
    notes: reviveNotesArray(raw.notes),
    history: Array.isArray(raw.history)
      ? raw.history.map(h => ({ board: [...h.board], notes: reviveNotesArray(h.notes) }))
      : [],
    future: Array.isArray(raw.future)
      ? raw.future.map(f => ({ board: [...f.board], notes: reviveNotesArray(f.notes) }))
      : [],
    samuraiBoards: Array.isArray(raw.samuraiBoards)
      ? raw.samuraiBoards.map(b => [...b])
      : undefined,
    samuraiNotes: Array.isArray(raw.samuraiNotes)
      ? raw.samuraiNotes.map(n => reviveNotesArray(n))
      : undefined,
  }
}

// ─────────────────────────────────────────────────────────────
// Store interface
// ─────────────────────────────────────────────────────────────

export type PlacementOutcome = 'correct' | 'combo' | 'error' | 'noop'

interface GameStore {
  game: ActiveGame | null

  // Actions
  startGame: (puzzle: Puzzle, maxErrors?: number) => void
  selectCell: (cell: CellIndex | null) => void
  placeNumber: (value: number) => PlacementOutcome
  eraseCell: () => boolean
  toggleNote: (value: number) => boolean
  setMode: (mode: SelectionMode) => void
  undo: () => boolean
  redo: () => boolean
  pause: () => void
  resume: () => void
  tick: () => void
  applyHint: () => boolean
  resetGame: () => void
  autoFillNotes: () => void
  switchSamuraiGrid: (gridIndex: number) => void
  markResultRecorded: () => void
}

// ─────────────────────────────────────────────────────────────
// Store
// ─────────────────────────────────────────────────────────────

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      game: null,

      startGame(puzzle, maxErrors = 0) {
        const isSamurai = puzzle.mode === 'samurai' && puzzle.grids && puzzle.givensGrids
        const initialGivens = isSamurai ? [...puzzle.givensGrids![0]] : [...puzzle.givens]
        const initialSolution = isSamurai ? [...puzzle.grids![0]] : [...puzzle.solution]
        const normalizedPuzzle: Puzzle = {
          ...puzzle,
          givens: initialGivens,
          solution: initialSolution,
        }

        set({
          game: {
            puzzle: normalizedPuzzle,
            board: [...initialGivens],
            notes: emptyNotes(),
            selected: null,
            selectionMode: 'normal',
            errors: 0,
            maxErrors,
            hints: 3,
            elapsedSeconds: 0,
            isPaused: false,
            isComplete: false,
            isFailed: false,
            startedAt: Date.now(),
            history: [],
            future: [],
            combo: 0,
            lastCorrectAt: 0,
            activeGrid: 0,
            samuraiBoards: isSamurai ? puzzle.givensGrids!.map(g => [...g]) : undefined,
            samuraiNotes: isSamurai ? puzzle.givensGrids!.map(() => emptyNotes()) : undefined,
            resultRecorded: false,
          },
        })
      },

      selectCell(cell) {
        const { game } = get()
        if (!game) return
        set({ game: { ...game, selected: cell } })
      },

      placeNumber(value) {
        const { game } = get()
        if (!game || game.isComplete || game.isFailed || game.isPaused) return 'noop'
        const { selected, board, puzzle, notes } = game
        if (selected === null) return 'noop'
        if (puzzle.givens[selected] !== 0) return 'noop'
        if (puzzle.mode === 'mini' && (value < 1 || value > 4)) return 'noop'
        if (board[selected] === value) return 'noop'

        const hist = snapshot(board, notes)
        const newBoard = [...board]
        const newNotes = cloneNotes(notes)

        newBoard[selected] = value
        newNotes[selected] = new Set()

        const shouldAutoRemove = useSettingsStore.getState().settings.autoRemoveNotes
        if (value !== 0 && shouldAutoRemove) {
          const peers = puzzle.mode === 'mini'
            ? getMiniPeers(selected)
            : getConstraintPeers(selected, getSolverOptionsForPuzzle(puzzle))
          for (const p of peers) {
            newNotes[p].delete(value)
          }
        }

        const isCorrect = value === puzzle.solution[selected]
        const now = Date.now()
        let errors = game.errors
        let combo = game.combo
        let lastCorrectAt = game.lastCorrectAt

        if (value !== 0 && !isCorrect) {
          errors++
          combo = 0
        } else if (value !== 0 && isCorrect) {
          const withinWindow = now - lastCorrectAt < 10000
          combo = withinWindow ? combo + 1 : 1
          lastCorrectAt = now
        }

        let samuraiBoards = game.samuraiBoards?.map(b => [...b])
        let samuraiNotes = game.samuraiNotes?.map(n => cloneNotes(n))
        const activeGrid = game.activeGrid ?? 0
        if (puzzle.mode === 'samurai' && samuraiBoards && samuraiNotes) {
          samuraiBoards[activeGrid] = [...newBoard]
          samuraiNotes[activeGrid] = cloneNotes(newNotes)
          syncSamuraiCell(samuraiBoards, samuraiNotes, activeGrid, selected)
        }

        const isComplete = checkBoardComplete(newBoard, puzzle, samuraiBoards)
        const isFailed = game.maxErrors > 0 && errors >= game.maxErrors

        set({
          game: {
            ...game,
            board: newBoard,
            notes: newNotes,
            samuraiBoards,
            samuraiNotes,
            errors,
            combo,
            lastCorrectAt,
            isComplete,
            isFailed,
            history: [...game.history, hist],
            future: [],
          },
        })

        if (!isCorrect) return 'error'
        return combo >= 3 ? 'combo' : 'correct'
      },

      eraseCell() {
        const { game } = get()
        if (!game || game.isComplete || game.isFailed || game.isPaused) return false
        const { selected, board, notes, puzzle } = game
        if (selected === null) return false
        if (puzzle.givens[selected] !== 0) return false
        if (board[selected] === 0 && notes[selected].size === 0) return false

        const hist = snapshot(board, notes)
        const newBoard = [...board]
        const newNotes = cloneNotes(notes)
        newBoard[selected] = 0
        newNotes[selected] = new Set()

        const samuraiBoards = game.samuraiBoards?.map(b => [...b])
        const samuraiNotes = game.samuraiNotes?.map(n => cloneNotes(n))
        const activeGrid = game.activeGrid ?? 0
        if (puzzle.mode === 'samurai' && samuraiBoards && samuraiNotes) {
          samuraiBoards[activeGrid] = [...newBoard]
          samuraiNotes[activeGrid] = cloneNotes(newNotes)
          syncSamuraiCell(samuraiBoards, samuraiNotes, activeGrid, selected)
        }

        set({
          game: {
            ...game,
            board: newBoard,
            notes: newNotes,
            samuraiBoards,
            samuraiNotes,
            history: [...game.history, hist],
            future: [],
          },
        })
        return true
      },

      toggleNote(value) {
        const { game } = get()
        if (!game || game.isComplete || game.isFailed || game.isPaused) return false
        const { selected, board, notes, puzzle } = game
        if (selected === null) return false
        if (puzzle.givens[selected] !== 0) return false
        if (board[selected] !== 0) return false
        if (puzzle.mode === 'mini' && (value < 1 || value > 4)) return false

        const hist = snapshot(board, notes)
        const newNotes = cloneNotes(notes)
        if (newNotes[selected].has(value)) {
          newNotes[selected].delete(value)
        } else {
          newNotes[selected].add(value)
        }

        const samuraiBoards = game.samuraiBoards?.map(b => [...b])
        const samuraiNotes = game.samuraiNotes?.map(n => cloneNotes(n))
        const activeGrid = game.activeGrid ?? 0
        if (puzzle.mode === 'samurai' && samuraiBoards && samuraiNotes) {
          samuraiNotes[activeGrid] = cloneNotes(newNotes)
          syncSamuraiCell(samuraiBoards, samuraiNotes, activeGrid, selected)
        }

        set({
          game: {
            ...game,
            notes: newNotes,
            samuraiBoards,
            samuraiNotes,
            history: [...game.history, hist],
            future: [],
          },
        })
        return true
      },

      setMode(mode) {
        const { game } = get()
        if (!game) return
        set({ game: { ...game, selectionMode: mode } })
      },

      undo() {
        const { game } = get()
        if (!game || game.isComplete || game.isFailed || game.isPaused) return false
        if (game.history.length === 0) return false
        const prev = game.history[game.history.length - 1]
        const future = [snapshot(game.board, game.notes), ...game.future]
        const nextBoard = [...prev.board]
        const nextNotes = cloneNotes(prev.notes)

        const samuraiBoards = game.samuraiBoards?.map(b => [...b])
        const samuraiNotes = game.samuraiNotes?.map(n => cloneNotes(n))
        const activeGrid = game.activeGrid ?? 0
        if (game.puzzle.mode === 'samurai' && samuraiBoards && samuraiNotes) {
          samuraiBoards[activeGrid] = [...nextBoard]
          samuraiNotes[activeGrid] = cloneNotes(nextNotes)
          syncSamuraiAllOverlaps(samuraiBoards, samuraiNotes, activeGrid)
        }

        set({
          game: {
            ...game,
            board: nextBoard,
            notes: nextNotes,
            samuraiBoards,
            samuraiNotes,
            history: game.history.slice(0, -1),
            future,
          },
        })
        return true
      },

      redo() {
        const { game } = get()
        if (!game || game.isComplete || game.isFailed || game.isPaused) return false
        if (game.future.length === 0) return false
        const next = game.future[0]
        const history = [...game.history, snapshot(game.board, game.notes)]
        const nextBoard = [...next.board]
        const nextNotes = cloneNotes(next.notes)

        const samuraiBoards = game.samuraiBoards?.map(b => [...b])
        const samuraiNotes = game.samuraiNotes?.map(n => cloneNotes(n))
        const activeGrid = game.activeGrid ?? 0
        if (game.puzzle.mode === 'samurai' && samuraiBoards && samuraiNotes) {
          samuraiBoards[activeGrid] = [...nextBoard]
          samuraiNotes[activeGrid] = cloneNotes(nextNotes)
          syncSamuraiAllOverlaps(samuraiBoards, samuraiNotes, activeGrid)
        }

        set({
          game: {
            ...game,
            board: nextBoard,
            notes: nextNotes,
            samuraiBoards,
            samuraiNotes,
            history,
            future: game.future.slice(1),
          },
        })
        return true
      },

      pause() {
        const { game } = get()
        if (!game) return
        set({ game: { ...game, isPaused: true } })
      },

      resume() {
        const { game } = get()
        if (!game) return
        set({ game: { ...game, isPaused: false } })
      },

      tick() {
        const { game } = get()
        if (!game || game.isPaused || game.isComplete || game.isFailed) return
        set({ game: { ...game, elapsedSeconds: game.elapsedSeconds + 1 } })
      },

      applyHint() {
        const { game } = get()
        if (!game || game.isComplete || game.isFailed || game.isPaused || game.hints <= 0) return false

        const { board, puzzle, selected, notes } = game
        let targetCell: number | undefined
        let targetValue: number | undefined

        if (puzzle.mode !== 'mini') {
          const hasWrongCells = board.some((v, i) => v !== 0 && v !== puzzle.solution[i])
          if (!hasWrongCells) {
            const result = findNextTechnique(board, getSolverOptionsForPuzzle(puzzle))
            if (result && result.cell !== undefined && result.value !== undefined) {
              targetCell = result.cell
              targetValue = result.value
            }
          }
        }

        if (targetCell === undefined || targetValue === undefined) {
          const activeCells = puzzle.mode === 'mini'
            ? MINI_CELLS
            : Array.from({ length: 81 }, (_, i) => i)

          if (
            selected !== null &&
            activeCells.includes(selected) &&
            puzzle.givens[selected] === 0 &&
            board[selected] !== puzzle.solution[selected]
          ) {
            targetCell = selected
            targetValue = puzzle.solution[selected]
          } else {
            const firstUnsolved = activeCells.find(
              c => puzzle.givens[c] === 0 && board[c] !== puzzle.solution[c]
            )
            if (firstUnsolved !== undefined) {
              targetCell = firstUnsolved
              targetValue = puzzle.solution[firstUnsolved]
            }
          }
        }

        if (targetCell === undefined || targetValue === undefined) return false

        const hist = snapshot(board, notes)
        const newBoard = [...board]
        const newNotes = cloneNotes(notes)
        newBoard[targetCell] = targetValue
        newNotes[targetCell] = new Set()

        if (useSettingsStore.getState().settings.autoRemoveNotes) {
          const peers = puzzle.mode === 'mini'
            ? getMiniPeers(targetCell)
            : getConstraintPeers(targetCell, getSolverOptionsForPuzzle(puzzle))
          for (const p of peers) {
            newNotes[p].delete(targetValue)
          }
        }

        const samuraiBoards = game.samuraiBoards?.map(b => [...b])
        const samuraiNotes = game.samuraiNotes?.map(n => cloneNotes(n))
        const activeGrid = game.activeGrid ?? 0
        if (puzzle.mode === 'samurai' && samuraiBoards && samuraiNotes) {
          samuraiBoards[activeGrid] = [...newBoard]
          samuraiNotes[activeGrid] = cloneNotes(newNotes)
          syncSamuraiCell(samuraiBoards, samuraiNotes, activeGrid, targetCell)
        }

        const isComplete = checkBoardComplete(newBoard, puzzle, samuraiBoards)

        set({
          game: {
            ...game,
            board: newBoard,
            notes: newNotes,
            samuraiBoards,
            samuraiNotes,
            selected: targetCell,
            hints: game.hints - 1,
            history: [...game.history, hist],
            future: [],
            isComplete,
          },
        })
        return true
      },

      resetGame() {
        const { game } = get()
        if (!game) return
        const isSamurai = game.puzzle.mode === 'samurai' && game.puzzle.grids && game.puzzle.givensGrids
        const initialGivens = isSamurai ? [...game.puzzle.givensGrids![0]] : [...game.puzzle.givens]
        const initialSolution = isSamurai ? [...game.puzzle.grids![0]] : [...game.puzzle.solution]

        set({
          game: {
            ...game,
            puzzle: {
              ...game.puzzle,
              givens: initialGivens,
              solution: initialSolution,
            },
            board: [...initialGivens],
            notes: emptyNotes(),
            samuraiBoards: isSamurai ? game.puzzle.givensGrids!.map(g => [...g]) : undefined,
            samuraiNotes: isSamurai ? game.puzzle.givensGrids!.map(() => emptyNotes()) : undefined,
            activeGrid: 0,
            selected: null,
            selectionMode: 'normal',
            errors: 0,
            hints: 3,
            elapsedSeconds: 0,
            isPaused: false,
            isComplete: false,
            isFailed: false,
            startedAt: Date.now(),
            history: [],
            future: [],
            combo: 0,
            lastCorrectAt: 0,
            resultRecorded: false,
          },
        })
      },

      autoFillNotes() {
        const { game } = get()
        if (!game || game.isComplete || game.isFailed || game.isPaused) return
        const { board, puzzle, notes } = game
        const hist = snapshot(board, notes)
        const newNotes: Notes = emptyNotes()

        if (puzzle.mode === 'mini') {
          for (const cell of MINI_CELLS) {
            if (board[cell] !== 0 || puzzle.givens[cell] !== 0) continue
            for (let v = 1; v <= 4; v++) {
              if (isMiniPlacementValid(board, cell, v)) {
                newNotes[cell].add(v)
              }
            }
          }
        } else {
          const opts = getSolverOptionsForPuzzle(puzzle)
          for (let cell = 0; cell < 81; cell++) {
            if (board[cell] !== 0 || puzzle.givens[cell] !== 0) continue
            for (let v = 1; v <= 9; v++) {
              if (isPlacementValid(board, cell, v, opts)) {
                newNotes[cell].add(v)
              }
            }
          }
        }

        const samuraiBoards = game.samuraiBoards?.map(b => [...b])
        const samuraiNotes = game.samuraiNotes?.map(n => cloneNotes(n))
        const activeGrid = game.activeGrid ?? 0
        if (puzzle.mode === 'samurai' && samuraiBoards && samuraiNotes) {
          samuraiNotes[activeGrid] = cloneNotes(newNotes)
          syncSamuraiAllOverlaps(samuraiBoards, samuraiNotes, activeGrid)
        }

        set({
          game: {
            ...game,
            notes: newNotes,
            samuraiBoards,
            samuraiNotes,
            history: [...game.history, hist],
            future: [],
          },
        })
      },

      switchSamuraiGrid(gridIndex) {
        const { game } = get()
        if (!game || game.puzzle.mode !== 'samurai') return
        if (!game.puzzle.grids || !game.puzzle.givensGrids) return
        if (gridIndex < 0 || gridIndex >= 5 || gridIndex === (game.activeGrid ?? 0)) return

        const currentIdx = game.activeGrid ?? 0
        const samuraiBoards = game.samuraiBoards
          ? game.samuraiBoards.map(b => [...b])
          : game.puzzle.givensGrids.map(g => [...g])
        const samuraiNotes = game.samuraiNotes
          ? game.samuraiNotes.map(n => cloneNotes(n))
          : game.puzzle.givensGrids.map(() => emptyNotes())

        samuraiBoards[currentIdx] = [...game.board]
        samuraiNotes[currentIdx] = cloneNotes(game.notes)
        syncSamuraiAllOverlaps(samuraiBoards, samuraiNotes, currentIdx)

        set({
          game: {
            ...game,
            activeGrid: gridIndex,
            puzzle: {
              ...game.puzzle,
              givens: [...game.puzzle.givensGrids[gridIndex]],
              solution: [...game.puzzle.grids[gridIndex]],
            },
            board: [...samuraiBoards[gridIndex]],
            notes: cloneNotes(samuraiNotes[gridIndex]),
            samuraiBoards,
            samuraiNotes,
            selected: null,
            history: [],
            future: [],
          },
        })
      },

      markResultRecorded() {
        const { game } = get()
        if (!game || game.resultRecorded) return
        set({ game: { ...game, resultRecorded: true } })
      },
    }),
    {
      name: 'sudoku-game',
      storage: gameStorage,
      partialize: (state) => ({ game: state.game }),
      merge: (persistedState, currentState) => {
        const typed = persistedState as Partial<GameStore> | undefined
        return {
          ...currentState,
          game: reviveActiveGame(typed?.game ?? null),
        }
      },
    }
  )
)
