import { useMemo, useCallback } from 'react'
import { motion } from 'framer-motion'
import { clsx } from 'clsx'
import { SudokuCell, type EdgeBorders } from './SudokuCell'
import { useGameStore, getSamuraiOverlapCells } from '@/stores/gameStore'
import { useAudio } from '@/hooks/useAudio'
import type { Puzzle, Cage } from '@/types'
import {
  getConstraintPeers,
  getMiniPeers,
  getSolverOptionsForPuzzle,
  HYPER_REGIONS,
  MINI_CELLS,
} from '@/core/sudoku/solver'

interface SudokuBoardProps {
  puzzle: Puzzle
  className?: string
}

const CAGE_COLORS = [
  'rgba(0,212,255,0.08)',
  'rgba(157,0,255,0.08)',
  'rgba(0,255,135,0.08)',
  'rgba(255,215,0,0.08)',
  'rgba(255,107,53,0.08)',
  'rgba(255,0,153,0.08)',
  'rgba(34,197,94,0.08)',
  'rgba(99,102,241,0.08)',
]

const JIGSAW_COLORS = [
  'rgba(0,212,255,0.07)',
  'rgba(157,0,255,0.07)',
  'rgba(0,255,135,0.07)',
  'rgba(255,215,0,0.07)',
  'rgba(255,107,53,0.07)',
  'rgba(255,0,153,0.07)',
  'rgba(34,197,94,0.07)',
  'rgba(99,102,241,0.07)',
  'rgba(244,63,94,0.07)',
]

const HYPER_CELL_SET = new Set(HYPER_REGIONS.flat())

export function SudokuBoard({ puzzle, className }: SudokuBoardProps) {
  const { game, selectCell } = useGameStore()
  const { play } = useAudio()

  const selected = game?.selected ?? null
  const board = game?.board
  const activeGrid = game?.activeGrid ?? 0
  const isMini = puzzle.mode === 'mini'
  const isJigsaw = puzzle.mode === 'jigsaw' && Boolean(puzzle.regions)

  const { highlighted, sameValue } = useMemo(() => {
    if (selected === null || !board) {
      return { highlighted: new Set<number>(), sameValue: new Set<number>() }
    }

    const highlighted = isMini
      ? getMiniPeers(selected)
      : getConstraintPeers(selected, getSolverOptionsForPuzzle(puzzle))

    const sameValue = new Set<number>()
    const selVal = board[selected]
    if (selVal !== 0) {
      const cells = isMini ? MINI_CELLS : Array.from({ length: 81 }, (_, i) => i)
      for (const c of cells) {
        if (c !== selected && board[c] === selVal) {
          sameValue.add(c)
        }
      }
    }

    return { highlighted, sameValue }
  }, [selected, board, puzzle, isMini])

  const handleSelect = useCallback((cell: number) => {
    play('cell_select')
    selectCell(cell)
  }, [selectCell, play])

  const cageMap = useMemo(() => {
    if (!puzzle.cages) return null
    const map = new Map<number, Cage & { color: string; topLeftCell: number }>()
    puzzle.cages.forEach((cage, i) => {
      const color = CAGE_COLORS[i % CAGE_COLORS.length]
      const topLeftCell = Math.min(...cage.cells)
      cage.cells.forEach(c => map.set(c, { ...cage, color, topLeftCell }))
    })
    return map
  }, [puzzle.cages])

  const jigsawColors = useMemo(() => {
    if (!puzzle.regions) return null
    return puzzle.regions.map(r => JIGSAW_COLORS[r % JIGSAW_COLORS.length])
  }, [puzzle.regions])

  const jigsawBordersMap = useMemo(() => {
    if (!puzzle.regions) return null
    const regs = puzzle.regions
    return Array.from({ length: 81 }, (_, idx): EdgeBorders => {
      const r = Math.floor(idx / 9)
      const c = idx % 9
      const reg = regs[idx]
      return {
        top: r > 0 && regs[(r - 1) * 9 + c] !== reg,
        right: c < 8 && regs[r * 9 + (c + 1)] !== reg,
        bottom: r < 8 && regs[(r + 1) * 9 + c] !== reg,
        left: c > 0 && regs[r * 9 + (c - 1)] !== reg,
      }
    })
  }, [puzzle.regions])

  const samuraiOverlapCells = useMemo(() => {
    if (puzzle.mode !== 'samurai') return null
    return getSamuraiOverlapCells(activeGrid)
  }, [puzzle.mode, activeGrid])

  if (!game) return null

  const gridSize = isMini ? 4 : 9
  const cellCount = isMini ? 16 : 81

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className={clsx('relative w-full', className)}
    >
      {/* Outer glow ring */}
      <div className="absolute -inset-px rounded-xl bg-gradient-to-br from-[#00d4ff]/20 to-[#9d00ff]/20 blur-sm" />

      {/* Board container */}
      <div
        className={clsx(
          'sudoku-board-surface relative rounded-xl overflow-hidden',
          'border-2 border-white/20',
          'bg-[#050b14]',
          puzzle.mode === 'diagonal' && 'shadow-[0_0_30px_rgba(0,212,255,0.15)]'
        )}
      >
        {/* Diagonal lines for diagonal mode */}
        {puzzle.mode === 'diagonal' && (
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none z-10"
            preserveAspectRatio="none"
          >
            <line x1="0" y1="0" x2="100%" y2="100%"
              stroke="rgba(0,212,255,0.16)" strokeWidth="1.5" strokeDasharray="4 4" />
            <line x1="100%" y1="0" x2="0" y2="100%"
              stroke="rgba(157,0,255,0.16)" strokeWidth="1.5" strokeDasharray="4 4" />
          </svg>
        )}

        {/* Grid */}
        <div
          className={clsx('grid', isMini ? 'grid-cols-4' : 'grid-cols-9')}
          style={{ display: 'grid', gridTemplateColumns: `repeat(${gridSize}, 1fr)` }}
        >
          {Array.from({ length: cellCount }, (_, i) => {
            const boardIdx = isMini
              ? Math.floor(i / 4) * 9 + (i % 4)
              : i

            const cageInfo = cageMap?.get(boardIdx)
            const jigsawColor = jigsawColors?.[boardIdx]
            const isTopOfCage = cageInfo ? cageInfo.topLeftCell === boardIdx : false

            const row = Math.floor(boardIdx / 9)
            const col = boardIdx % 9
            const cageBorderStyle = cageInfo
              ? {
                  borderTopStyle: (row === 0 || cageMap?.get((row - 1) * 9 + col)?.id !== cageInfo.id ? 'dashed' : 'none') as 'dashed' | 'none',
                  borderRightStyle: (col === 8 || cageMap?.get(row * 9 + (col + 1))?.id !== cageInfo.id ? 'dashed' : 'none') as 'dashed' | 'none',
                  borderBottomStyle: (row === 8 || cageMap?.get((row + 1) * 9 + col)?.id !== cageInfo.id ? 'dashed' : 'none') as 'dashed' | 'none',
                  borderLeftStyle: (col === 0 || cageMap?.get(row * 9 + (col - 1))?.id !== cageInfo.id ? 'dashed' : 'none') as 'dashed' | 'none',
                  borderWidth: '1px',
                  borderColor: 'rgba(255,215,0,0.45)',
                }
              : undefined

            return (
              <div
                key={boardIdx}
                className="relative"
                style={{
                  backgroundColor: cageInfo?.color ?? jigsawColor ?? undefined,
                }}
              >
                {/* Cage sum label */}
                {isTopOfCage && cageInfo && (
                  <span
                    className="absolute top-0.5 left-0.5 text-[0.5rem] font-bold text-[#ffd700] z-20 leading-none pointer-events-none"
                    style={{ textShadow: '0 0 4px rgba(255,215,0,0.8)' }}
                  >
                    {cageInfo.sum}
                  </span>
                )}
                {/* Killer cage perimeter */}
                {cageInfo && (
                  <div
                    className="absolute inset-[1px] pointer-events-none z-10"
                    style={cageBorderStyle}
                  />
                )}

                <SudokuCell
                  index={boardIdx}
                  puzzle={puzzle}
                  isSelected={selected === boardIdx}
                  isHighlighted={highlighted.has(boardIdx)}
                  isSameValue={sameValue.has(boardIdx)}
                  isMini={isMini}
                  isJigsaw={isJigsaw}
                  isHyperRegion={puzzle.mode === 'hyper' && HYPER_CELL_SET.has(boardIdx)}
                  isSamuraiOverlap={Boolean(samuraiOverlapCells?.has(boardIdx))}
                  jigsawBorders={jigsawBordersMap?.[boardIdx]}
                  onSelect={() => handleSelect(boardIdx)}
                />
              </div>
            )
          })}
        </div>

        {/* Box dividers */}
        {isMini ? (
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
            preserveAspectRatio="none"
          >
            <line x1="50%" y1="0" x2="50%" y2="100%" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
            <line x1="0" y1="50%" x2="100%" y2="50%" stroke="rgba(255,255,255,0.28)" strokeWidth="2" />
          </svg>
        ) : !isJigsaw && (
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none z-20"
            preserveAspectRatio="none"
          >
            <line x1="33.33%" y1="0" x2="33.33%" y2="100%" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
            <line x1="66.67%" y1="0" x2="66.67%" y2="100%" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
            <line x1="0" y1="33.33%" x2="100%" y2="33.33%" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
            <line x1="0" y1="66.67%" x2="100%" y2="66.67%" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
          </svg>
        )}
      </div>
    </motion.div>
  )
}
