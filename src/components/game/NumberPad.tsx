import { motion } from 'framer-motion'
import { clsx } from 'clsx'
import { useGameStore } from '@/stores/gameStore'
import { useAudio, vibrate } from '@/hooks/useAudio'
import { MINI_CELLS } from '@/core/sudoku/solver'

interface NumberPadProps {
  isMini?: boolean
}

export function NumberPad({ isMini = false }: NumberPadProps) {
  const { game, placeNumber, toggleNote } = useGameStore()
  const { play } = useAudio()

  if (!game) return null

  const numbers = isMini ? [1, 2, 3, 4] : [1, 2, 3, 4, 5, 6, 7, 8, 9]
  const isNotesMode = game.selectionMode === 'notes'
  const activeIndices = isMini ? MINI_CELLS : Array.from({ length: 81 }, (_, i) => i)

  const remainingByNumber = new Map<number, number>()
  const completedNumbers = new Set<number>()
  for (const v of numbers) {
    let total = 0
    let correctOnBoard = 0
    for (const idx of activeIndices) {
      if (game.puzzle.solution[idx] === v) {
        total++
        if (game.board[idx] === v) correctOnBoard++
      }
    }
    const remaining = Math.max(0, total - correctOnBoard)
    remainingByNumber.set(v, remaining)
    if (remaining === 0) completedNumbers.add(v)
  }

  function handleNumber(n: number) {
    if (isNotesMode) {
      if (toggleNote(n)) {
        play('note_toggle')
        vibrate(8)
      }
    } else {
      const outcome = placeNumber(n)
      if (outcome === 'combo') {
        play('combo')
        vibrate([10, 30, 15])
      } else if (outcome === 'correct') {
        play('number_correct')
        vibrate(12)
      } else if (outcome === 'error') {
        play('number_error')
        vibrate([30, 40, 30])
      }
    }
  }

  return (
    <div
      className={clsx(
        'grid gap-2',
        isMini ? 'grid-cols-4' : 'grid-cols-9'
      )}
    >
      {numbers.map(n => {
        const isComplete = completedNumbers.has(n)
        const isSelected = game.selected !== null && game.board[game.selected] === n
        const remaining = remainingByNumber.get(n) ?? 0

        return (
          <motion.button
            key={n}
            whileTap={{ scale: 0.88 }}
            whileHover={{ scale: 1.05 }}
            onClick={() => handleNumber(n)}
            disabled={isComplete && !isNotesMode}
            aria-label={`Place number ${n}${isNotesMode ? ' as note' : ''}`}
            className={clsx(
              'relative flex flex-col items-center justify-center',
              'rounded-xl font-bold transition-all duration-200',
              'aspect-square min-h-[44px]',
              'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00d4ff]/50',
              isComplete && !isNotesMode
                ? 'opacity-30 cursor-not-allowed glass'
                : isSelected
                ? 'bg-[#00d4ff]/20 border border-[#00d4ff]/60 text-[#00d4ff]'
                : isNotesMode
                ? 'glass border border-[#9d00ff]/40 text-[#9d00ff] hover:bg-[#9d00ff]/10'
                : 'glass cyber-border text-white hover:bg-[#00d4ff]/10 hover:text-[#00d4ff] hover:border-[#00d4ff]/40'
            )}
            style={
              isSelected
                ? { boxShadow: '0 0 12px rgba(0,212,255,0.3)' }
                : isNotesMode
                ? { boxShadow: '0 0 8px rgba(157,0,255,0.2)' }
                : undefined
            }
          >
            <span className="text-base sm:text-lg md:text-xl leading-none">{n}</span>
            {!isComplete && (
              <span className="absolute bottom-0.5 right-1 text-[0.5rem] opacity-40 font-normal">
                {remaining}
              </span>
            )}
          </motion.button>
        )
      })}
    </div>
  )
}
