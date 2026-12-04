import React from 'react'
import { motion } from 'framer-motion'
import { Star, Clock, Zap, Trophy, Play, Home } from 'lucide-react'
import { useGameStore } from '@/stores/gameStore'
import { useNavStore } from '@/stores/navStore'
import { useProgressStore, XP_REWARDS, COIN_REWARDS } from '@/stores/progressStore'
import { useAudio } from '@/hooks/useAudio'
import { formatTime } from '@/utils/formatting'
import { XPBar } from '@/components/ui/Progress'
import { getPuzzleForMode } from '@/core/sudoku/generator'

const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.3 } } },
  item: { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } },
}

export function CompletionScreen() {
  const { game, startGame } = useGameStore()
  const { navigate } = useNavStore()
  const { progress } = useProgressStore()
  const { play } = useAudio()

  if (!game) return null

  const { elapsedSeconds, errors, hints, puzzle } = game
  const xpEarned = XP_REWARDS[puzzle.difficulty]
  const coinsEarned = COIN_REWARDS[puzzle.difficulty]
  const isPerfect = errors === 0 && hints === 3  // no hints used

  // Star rating (1-3 stars)
  const stars = errors === 0 && hints === 3 ? 3 : errors <= 2 ? 2 : 1

  function handlePlayAgain() {
    play('click')
    const newPuzzle = getPuzzleForMode(puzzle.mode, puzzle.difficulty)
    startGame(newPuzzle)
    navigate('game')
  }

  function handleHome() {
    play('click')
    navigate('home')
  }

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 bg-cyber-grid" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#00ff87]/5 via-transparent to-[#9d00ff]/5 pointer-events-none" />

      <div className="relative flex-1 flex flex-col items-center justify-center max-w-sm mx-auto w-full px-6 gap-6 py-8">

        {/* Trophy animation */}
        <motion.div
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', damping: 12, stiffness: 200, delay: 0.1 }}
          className="text-center"
        >
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="text-7xl mb-2"
          >
            {isPerfect ? '🏆' : stars >= 2 ? '🥇' : '⭐'}
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-4xl font-black gradient-cyber-text"
          >
            {isPerfect ? 'Perfect!' : 'Solved!'}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-slate-400 text-sm mt-1 capitalize"
          >
            {puzzle.mode} · {puzzle.difficulty}
          </motion.p>
        </motion.div>

        {/* Stars */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4, type: 'spring' }}
          className="flex gap-3"
        >
          {Array.from({ length: 3 }, (_, i) => (
            <motion.div
              key={i}
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.5 + i * 0.12, type: 'spring', damping: 12 }}
            >
              <Star
                size={36}
                className={i < stars ? 'text-[#ffd700] fill-[#ffd700]' : 'text-slate-700 fill-slate-800'}
                style={i < stars ? { filter: 'drop-shadow(0 0 8px rgba(255,215,0,0.8))' } : {}}
              />
            </motion.div>
          ))}
        </motion.div>

        {/* Stats grid */}
        <motion.div
          variants={stagger.container}
          initial="hidden"
          animate="show"
          className="w-full glass-dark rounded-2xl border border-white/10 p-4"
        >
          <div className="grid grid-cols-3 gap-4 text-center">
            <motion.div variants={stagger.item}>
              <div className="flex items-center justify-center gap-1 mb-1">
                <Clock size={12} className="text-[#00d4ff]" />
                <span className="text-xs text-slate-500">Time</span>
              </div>
              <div className="text-lg font-bold text-white font-mono">{formatTime(elapsedSeconds)}</div>
            </motion.div>
            <motion.div variants={stagger.item}>
              <div className="flex items-center justify-center gap-1 mb-1">
                <Zap size={12} className="text-red-400" />
                <span className="text-xs text-slate-500">Errors</span>
              </div>
              <div className={`text-lg font-bold font-mono ${errors === 0 ? 'text-[#00ff87]' : 'text-red-400'}`}>
                {errors}
              </div>
            </motion.div>
            <motion.div variants={stagger.item}>
              <div className="flex items-center justify-center gap-1 mb-1">
                <Trophy size={12} className="text-[#ffd700]" />
                <span className="text-xs text-slate-500">Hints</span>
              </div>
              <div className={`text-lg font-bold font-mono ${hints === 3 ? 'text-[#00ff87]' : 'text-[#ffd700]'}`}>
                {3 - hints} used
              </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Rewards */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="w-full"
        >
          <div className="text-xs text-slate-500 uppercase tracking-widest mb-2 text-center">Rewards Earned</div>
          <div className="flex gap-3">
            <div className="flex-1 glass rounded-xl p-3 text-center border border-[#9d00ff]/30">
              <div className="text-[#9d00ff] font-black text-xl">+{xpEarned}</div>
              <div className="text-xs text-slate-400">XP</div>
            </div>
            <div className="flex-1 glass rounded-xl p-3 text-center border border-[#ffd700]/30">
              <div className="text-[#ffd700] font-black text-xl">+{coinsEarned}</div>
              <div className="text-xs text-slate-400">Coins</div>
            </div>
            <div className="flex-1 glass rounded-xl p-3 text-center border border-[#00ff87]/30">
              <div className="text-[#00ff87] font-black text-xl">+{stars}</div>
              <div className="text-xs text-slate-400">{stars > 1 ? 'Stars' : 'Star'}</div>
            </div>
          </div>
        </motion.div>

        {/* XP Bar */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
          className="w-full"
        >
          <XPBar xp={progress.xp} nextLevelXP={progress.nextLevelXP} level={progress.level} />
        </motion.div>

        {/* Action buttons */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.0 }}
          className="w-full space-y-3"
        >
          <button
            onClick={handlePlayAgain}
            className="w-full bg-gradient-to-r from-[#00d4ff] to-[#9d00ff] text-white font-bold py-4 rounded-2xl text-lg flex items-center justify-center gap-3 hover:opacity-90 transition-opacity"
            style={{ boxShadow: '0 0 30px rgba(0,212,255,0.3)' }}
          >
            <Play size={20} className="fill-white" />
            {puzzle.mode === 'endless' ? 'Next Puzzle' : 'Play Again'}
          </button>

          <button
            onClick={handleHome}
            className="w-full glass rounded-2xl py-3 border border-white/10 text-slate-300 flex items-center justify-center gap-2 hover:text-white hover:border-white/20 transition-all"
          >
            <Home size={16} />
            Back to Home
          </button>
        </motion.div>
      </div>
    </div>
  )
}
