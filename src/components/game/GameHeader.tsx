import { motion } from 'framer-motion'
import { Pause, Clock, Heart, Zap } from 'lucide-react'
import { useGameStore } from '@/stores/gameStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { useNavStore } from '@/stores/navStore'
import { useAudio } from '@/hooks/useAudio'
import { formatTime } from '@/utils/formatting'
import type { Puzzle } from '@/types'

interface GameHeaderProps {
  puzzle: Puzzle
}

const DIFFICULTY_COLORS: Record<string, string> = {
  beginner: '#00ff87',
  easy:     '#00d4ff',
  medium:   '#9d00ff',
  hard:     '#f59e0b',
  expert:   '#ff6b35',
  master:   '#ff0099',
}

export function GameHeader({ puzzle }: GameHeaderProps) {
  const { game, pause } = useGameStore()
  const showTimer = useSettingsStore(s => s.settings.showTimer)
  const { navigate } = useNavStore()
  const { play } = useAudio()

  if (!game) return null

  const diffColor = DIFFICULTY_COLORS[puzzle.difficulty] ?? '#00d4ff'

  function handlePause() {
    play('pause')
    pause()
    navigate('pause')
  }

  const livesRemaining = game.maxErrors > 0
    ? game.maxErrors - game.errors
    : null

  return (
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center justify-between px-4 py-3"
    >
      {/* Mode & Difficulty */}
      <div className="flex flex-col">
        <span className="text-xs text-slate-500 uppercase tracking-widest font-medium">
          {puzzle.mode.replace('-', ' ')}
        </span>
        <span
          className="text-sm font-bold capitalize"
          style={{ color: diffColor, textShadow: `0 0 8px ${diffColor}60` }}
        >
          {puzzle.difficulty}
        </span>
      </div>

      {/* Center: Timer */}
      {showTimer ? (
        <div className="flex items-center gap-2">
          <Clock size={14} className="text-[#00d4ff]" />
          <span className="font-mono text-xl font-bold text-white tracking-widest">
            {formatTime(game.elapsedSeconds)}
          </span>
        </div>
      ) : (
        <div className="text-xs text-slate-600 uppercase tracking-widest">Timer Hidden</div>
      )}

      {/* Right: Errors / Lives + Pause */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          {livesRemaining !== null ? (
            Array.from({ length: game.maxErrors }, (_, i) => (
              <motion.div
                key={i}
                animate={{ scale: i < livesRemaining ? 1 : 0.7 }}
              >
                <Heart
                  size={16}
                  className={i < livesRemaining ? 'text-red-400 fill-red-400' : 'text-red-900 fill-red-900'}
                />
              </motion.div>
            ))
          ) : (
            game.errors > 0 && (
              <div className="flex items-center gap-1 text-red-400 text-sm">
                <Zap size={12} />
                <span className="font-mono">{game.errors}</span>
              </div>
            )
          )}
        </div>

        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={handlePause}
          className="p-2 rounded-xl glass cyber-border text-[#00d4ff] hover:bg-[#00d4ff]/10 transition-colors"
          aria-label="Pause game"
        >
          <Pause size={16} />
        </motion.button>
      </div>
    </motion.div>
  )
}
