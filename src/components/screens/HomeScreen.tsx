import React from 'react'
import { motion } from 'framer-motion'
import { Play, Calendar, Trophy, BarChart2, Settings, User, Zap } from 'lucide-react'
import { useNavStore } from '@/stores/navStore'
import { useProgressStore, getRankForLevel } from '@/stores/progressStore'
import { useStatsStore } from '@/stores/statsStore'
import { useAudio } from '@/hooks/useAudio'
import { XPBar } from '@/components/ui/Progress'
import { useGameStore } from '@/stores/gameStore'
import { formatTime } from '@/utils/formatting'

const stagger = {
  container: { hidden: {} as const, show: { transition: { staggerChildren: 0.06 } } },
  item: {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 25 } },
  },
}

export function HomeScreen() {
  const { navigate } = useNavStore()
  const { progress } = useProgressStore()
  const { stats } = useStatsStore()
  const { game, resume } = useGameStore()
  const { play } = useAudio()
  const rank = getRankForLevel(progress.level)

  function nav(screen: Parameters<typeof navigate>[0]) {
    play('click')
    navigate(screen)
  }

  return (
    <div className="flex flex-col min-h-screen bg-cyber-grid overflow-hidden relative">
      {/* Ambient glow blobs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-[#00d4ff]/5 blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 rounded-full bg-[#9d00ff]/5 blur-3xl pointer-events-none" />

      <div className="flex-1 flex flex-col max-w-lg mx-auto w-full px-4 py-6 gap-6">

        {/* Header / Logo */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="text-center pt-4"
        >
          {/* Animated logo */}
          <div className="relative inline-block mb-2">
            <motion.div
              animate={{ rotate: [0, 360] }}
              transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
              className="absolute -inset-4 rounded-full border border-[#00d4ff]/20 border-dashed"
            />
            <motion.div
              animate={{ rotate: [360, 0] }}
              transition={{ duration: 15, repeat: Infinity, ease: 'linear' }}
              className="absolute -inset-8 rounded-full border border-[#9d00ff]/15 border-dashed"
            />
            <div className="text-5xl font-black gradient-cyber-text leading-none">
              ⬡
            </div>
          </div>

          <h1 className="text-4xl font-black tracking-tight mt-2">
            <span className="gradient-cyber-text">Sudoku</span>
            <span className="text-white"> Odyssey</span>
          </h1>
          <p className="text-slate-500 text-sm mt-1 tracking-widest uppercase">
            The Ultimate Puzzle Experience
          </p>
        </motion.div>

        {/* Player Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="glass-dark rounded-2xl border border-white/10 p-4"
        >
          <div className="flex items-center gap-3 mb-3">
            {/* Rank badge */}
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl font-bold glass"
              style={{ border: `2px solid ${rank.color}`, boxShadow: `0 0 16px ${rank.glowColor}` }}
            >
              <span style={{ color: rank.color, textShadow: `0 0 10px ${rank.color}` }}>
                {rank.icon}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-sm">
                  {rank.label}
                </span>
                <span className="text-xs text-slate-500 font-mono">Lv.{progress.level}</span>
              </div>
              <div className="flex items-center gap-3 text-xs text-slate-400 mt-0.5">
                <span>🏆 {stats.totalGamesWon} wins</span>
                <span>🔥 {stats.currentStreak} streak</span>
                <span>🪙 {progress.coins}</span>
              </div>
            </div>
          </div>
          <XPBar xp={progress.xp} nextLevelXP={progress.nextLevelXP} level={progress.level} />
        </motion.div>

        {/* Resume game button */}
        {game && !game.isComplete && !game.isFailed && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            <button
              onClick={() => {
                resume()
                nav('game')
              }}
              className="w-full glass rounded-xl border border-[#00ff87]/30 p-3 flex items-center gap-3 hover:bg-[#00ff87]/5 transition-colors"
            >
              <div className="w-8 h-8 rounded-lg bg-[#00ff87]/20 flex items-center justify-center">
                <Play size={14} className="text-[#00ff87] fill-[#00ff87]" />
              </div>
              <div className="flex-1 text-left">
                <div className="text-xs text-[#00ff87] font-bold">Resume Game</div>
                <div className="text-xs text-slate-400">
                  {game.puzzle.mode} · {game.puzzle.difficulty} · {formatTime(game.elapsedSeconds)}
                </div>
              </div>
              <Zap size={14} className="text-[#00ff87]" />
            </button>
          </motion.div>
        )}

        {/* Main actions */}
        <motion.div
          variants={stagger.container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-2 gap-3"
        >
          <motion.div variants={stagger.item}>
            <button
              onClick={() => nav('mode-select')}
              className="w-full glass rounded-2xl border border-[#00d4ff]/20 p-5 flex flex-col items-center gap-2 hover:bg-[#00d4ff]/5 hover:border-[#00d4ff]/40 transition-all group"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#00d4ff]/20 to-[#9d00ff]/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Play size={24} className="text-[#00d4ff] fill-[#00d4ff]" />
              </div>
              <span className="text-sm font-bold text-white">Play</span>
              <span className="text-xs text-slate-500">9 game modes</span>
            </button>
          </motion.div>

          <motion.div variants={stagger.item}>
            <button
              onClick={() => nav('daily')}
              className="w-full glass rounded-2xl border border-[#ffd700]/20 p-5 flex flex-col items-center gap-2 hover:bg-[#ffd700]/5 hover:border-[#ffd700]/40 transition-all group"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#ffd700]/20 to-[#ff6b35]/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Calendar size={24} className="text-[#ffd700]" />
              </div>
              <span className="text-sm font-bold text-white">Daily</span>
              <span className="text-xs text-slate-500">🔥 {stats.dailyStreak} day streak</span>
            </button>
          </motion.div>

          <motion.div variants={stagger.item}>
            <button
              onClick={() => nav('achievements')}
              className="w-full glass rounded-2xl border border-[#9d00ff]/20 p-5 flex flex-col items-center gap-2 hover:bg-[#9d00ff]/5 hover:border-[#9d00ff]/40 transition-all group"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#9d00ff]/20 to-[#ff0099]/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Trophy size={24} className="text-[#9d00ff]" />
              </div>
              <span className="text-sm font-bold text-white">Achievements</span>
              <span className="text-xs text-slate-500">Collect badges</span>
            </button>
          </motion.div>

          <motion.div variants={stagger.item}>
            <button
              onClick={() => nav('stats')}
              className="w-full glass rounded-2xl border border-[#00ff87]/20 p-5 flex flex-col items-center gap-2 hover:bg-[#00ff87]/5 hover:border-[#00ff87]/40 transition-all group"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#00ff87]/20 to-[#00d4ff]/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                <BarChart2 size={24} className="text-[#00ff87]" />
              </div>
              <span className="text-sm font-bold text-white">Statistics</span>
              <span className="text-xs text-slate-500">{stats.totalGamesWon} solved</span>
            </button>
          </motion.div>
        </motion.div>

        {/* Bottom row */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="flex gap-3"
        >
          <button
            onClick={() => nav('profile')}
            className="flex-1 glass rounded-xl border border-white/10 p-3 flex items-center justify-center gap-2 hover:bg-white/5 transition-colors text-slate-400 hover:text-white text-sm"
          >
            <User size={16} />
            Profile
          </button>
          <button
            onClick={() => nav('settings')}
            className="flex-1 glass rounded-xl border border-white/10 p-3 flex items-center justify-center gap-2 hover:bg-white/5 transition-colors text-slate-400 hover:text-white text-sm"
          >
            <Settings size={16} />
            Settings
          </button>
        </motion.div>

        {/* Footer with copyright and license information */}
        <footer className="text-center text-xs text-slate-500 pb-4 space-y-1">
          <div>Sudoku Odyssey v1.0 · All modes unlocked</div>
          <div className="text-slate-500 font-medium">
            © {new Date().getFullYear()} Wijaya Kusuma. All rights reserved.
          </div>
          <div className="text-slate-600 text-[11px] flex items-center justify-center gap-1.5 pt-0.5">
            <span>Licensed under</span>
            <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-slate-400 font-mono text-[10px]">
              MIT License
            </span>
          </div>
        </footer>
      </div>
    </div>
  )
}
