import { motion, AnimatePresence } from 'framer-motion'
import { clsx } from 'clsx'
import { useGameStore } from '@/stores/gameStore'
import { useSettingsStore } from '@/stores/settingsStore'
import type { Puzzle } from '@/types'

export interface EdgeBorders {
  top?: boolean
  right?: boolean
  bottom?: boolean
  left?: boolean
}

interface SudokuCellProps {
  index: number
  puzzle: Puzzle
  isSelected: boolean
  isHighlighted: boolean
  isSameValue: boolean
  isMini?: boolean
  isJigsaw?: boolean
  isHyperRegion?: boolean
  isSamuraiOverlap?: boolean
  jigsawBorders?: EdgeBorders
  onSelect: () => void
}

export function SudokuCell({
  index,
  puzzle,
  isSelected,
  isHighlighted,
  isSameValue,
  isMini = false,
  isJigsaw = false,
  isHyperRegion = false,
  isSamuraiOverlap = false,
  jigsawBorders,
  onSelect,
}: SudokuCellProps) {
  const game = useGameStore(s => s.game)
  const { settings } = useSettingsStore()

  if (!game) return null

  const value = game.board[index]
  const given = puzzle.givens[index] !== 0
  const rawNotes = game.notes[index]
  const notes = rawNotes instanceof Set ? rawNotes : new Set<number>()
  const solution = puzzle.solution[index]
  const isError = !given && value !== 0 && value !== solution && settings.highlightErrors
  const isEmpty = value === 0
  const hasNotes = notes.size > 0 && isEmpty

  const row = Math.floor(index / 9)
  const col = index % 9

  const borderClasses = isMini
    ? clsx(
        'border sudoku-cell-border border-white/10',
        col === 1 && 'border-r-white/30',
        row === 1 && 'border-b-white/30',
        col === 2 && 'border-l-white/30',
        row === 2 && 'border-t-white/30'
      )
    : isJigsaw
    ? clsx(
        'border sudoku-cell-border border-white/10',
        jigsawBorders?.top && 'border-t-2 border-t-[#ffd700]/55',
        jigsawBorders?.right && 'border-r-2 border-r-[#ffd700]/55',
        jigsawBorders?.bottom && 'border-b-2 border-b-[#ffd700]/55',
        jigsawBorders?.left && 'border-l-2 border-l-[#ffd700]/55'
      )
    : clsx(
        'border sudoku-cell-border border-white/10',
        (col === 2 || col === 5) && 'border-r-white/30',
        (row === 2 || row === 5) && 'border-b-white/30',
        (col === 3 || col === 6) && 'border-l-white/30',
        (row === 3 || row === 6) && 'border-t-white/30'
      )

  const noteValues = isMini ? [1, 2, 3, 4] : [1, 2, 3, 4, 5, 6, 7, 8, 9]

  return (
    <motion.div
      onClick={onSelect}
      whileTap={{ scale: 0.92 }}
      className={clsx(
        'relative flex items-center justify-center',
        'cursor-pointer select-none touch-none',
        'transition-colors duration-150',
        borderClasses,
        isHyperRegion && !isSelected && 'bg-[#00ff87]/[0.07]',
        isSamuraiOverlap && !isSelected && 'bg-[#ec4899]/[0.08]',
        isSelected && 'bg-[#00d4ff]/20 border-[#00d4ff]/60',
        !isSelected && isHighlighted && 'bg-white/5',
        !isSelected && isSameValue && value !== 0 && settings.highlightSameNumbers && 'bg-[#9d00ff]/15',
        isError && 'bg-red-500/15',
        !isSelected && !isHighlighted && !isSameValue && !isError && 'hover:bg-white/5'
      )}
      style={{ aspectRatio: '1' }}
      role="button"
      aria-label={`Cell row ${row + 1} column ${col + 1}${value ? ` value ${value}` : ' empty'}`}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onSelect()
        }
      }}
    >
      {/* Selection ring */}
      {isSelected && (
        <motion.div
          layoutId="cell-selection"
          className="absolute inset-0 border-2 border-[#00d4ff] rounded-sm pointer-events-none"
          style={{ boxShadow: '0 0 12px rgba(0,212,255,0.5), inset 0 0 12px rgba(0,212,255,0.1)' }}
          transition={{ type: 'spring', damping: 30, stiffness: 400 }}
        />
      )}

      {/* Number */}
      {!isEmpty && !hasNotes && (
        <motion.span
          key={`${index}-${value}`}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', damping: 15, stiffness: 400 }}
          className={clsx(
            'font-bold select-none leading-none',
            isMini ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-xl md:text-2xl',
            given
              ? 'sudoku-cell-given text-white/90'
              : isError
              ? 'text-red-400'
              : 'text-[#00d4ff]'
          )}
          style={given ? {} : !isError ? { textShadow: '0 0 8px rgba(0,212,255,0.6)' } : {}}
        >
          {value}
        </motion.span>
      )}

      {/* Notes grid (2×2 for mini, 3×3 for 9×9) */}
      {hasNotes && (
        <div
          className={clsx(
            'absolute inset-0.5 grid',
            isMini ? 'grid-cols-2 grid-rows-2' : 'grid-cols-3 grid-rows-3'
          )}
        >
          {noteValues.map(n => (
            <div
              key={n}
              className={clsx(
                'flex items-center justify-center leading-none font-medium',
                isMini ? 'text-xs' : 'text-[0.5rem] sm:text-[0.6rem]',
                notes.has(n) ? 'text-[#9d00ff]' : 'text-transparent'
              )}
              style={notes.has(n) ? { textShadow: '0 0 4px rgba(157,0,255,0.8)' } : {}}
            >
              {n}
            </div>
          ))}
        </div>
      )}

      {/* Error flash overlay */}
      <AnimatePresence>
        {isError && (
          <motion.div
            key="error-flash"
            initial={{ opacity: 0.6 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0 bg-red-500/20 pointer-events-none"
          />
        )}
      </AnimatePresence>
    </motion.div>
  )
}
