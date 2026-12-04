import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Play, Home, RefreshCw } from 'lucide-react'
import { useGameStore } from '@/stores/gameStore'
import { useNavStore } from '@/stores/navStore'
import { useAudio } from '@/hooks/useAudio'
import { formatTime } from '@/utils/formatting'

export function PauseScreen() {
  const { game, resume, resetGame } = useGameStore()
  const { navigate } = useNavStore()
  const { play } = useAudio()

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        play('click')
        resume()
        navigate('game')
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [play, resume, navigate])

  if (!game) return null

  function handleResume() {
    play('click')
    resume()
    navigate('game')
  }

  function handleHome() {
    play('click')
    navigate('home')
  }

  function handleRestart() {
    play('click')
    resetGame()
    navigate('game')
  }

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 bg-cyber-grid bg-cyber-950/95 backdrop-blur-md" />

      <div className="relative flex-1 flex flex-col items-center justify-center max-w-sm mx-auto w-full px-6 gap-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', damping: 20, stiffness: 300 }}
          className="w-full"
        >
          {/* Header */}
          <div className="text-center mb-8">
            <motion.div
              animate={{ opacity: [1, 0.4, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="text-6xl mb-3"
            >
              ⏸
            </motion.div>
            <h1 className="text-3xl font-black gradient-cyber-text">Paused</h1>
            <p className="text-slate-500 text-sm mt-1 capitalize">
              {game.puzzle.mode} · {game.puzzle.difficulty}
            </p>
          </div>

          {/* Stats */}
          <div className="glass-dark rounded-2xl border border-white/10 p-4 mb-6">
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-xl font-bold text-[#00d4ff] font-mono">{formatTime(game.elapsedSeconds)}</div>
                <div className="text-xs text-slate-500 mt-0.5">Time</div>
              </div>
              <div>
                <div className="text-xl font-bold text-[#ff6b35] font-mono">{game.errors}</div>
                <div className="text-xs text-slate-500 mt-0.5">Errors</div>
              </div>
              <div>
                <div className="text-xl font-bold text-[#ffd700] font-mono">{game.hints}</div>
                <div className="text-xs text-slate-500 mt-0.5">Hints left</div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={handleResume}
              className="w-full bg-gradient-to-r from-[#00d4ff] to-[#9d00ff] text-white font-bold py-4 rounded-2xl text-lg flex items-center justify-center gap-3"
              style={{ boxShadow: '0 0 30px rgba(0,212,255,0.3)' }}
            >
              <Play size={22} className="fill-white" />
              Resume
            </motion.button>

            <div className="grid grid-cols-2 gap-3">
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleRestart}
                className="glass rounded-xl py-3 flex items-center justify-center gap-2 border border-white/10 text-slate-300 hover:text-white hover:border-white/20 transition-colors"
              >
                <RefreshCw size={16} />
                Restart
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleHome}
                className="glass rounded-xl py-3 flex items-center justify-center gap-2 border border-white/10 text-slate-300 hover:text-white hover:border-white/20 transition-colors"
              >
                <Home size={16} />
                Home
              </motion.button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
