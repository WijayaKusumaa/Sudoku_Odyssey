import React from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft, Trophy, Clock, Flame, Target, Zap, Star } from 'lucide-react'
import { useNavStore } from '@/stores/navStore'
import { useStatsStore } from '@/stores/statsStore'
import { useAudio } from '@/hooks/useAudio'
import { formatTime, formatNumber } from '@/utils/formatting'
import type { GameMode } from '@/types'

const MODE_LABELS: Record<GameMode, string> = {
  classic:  'Classic',
  killer:   'Killer',
  hyper:    'Hyper',
  diagonal: 'Diagonal',
  mini:     'Mini 4×4',
  samurai:  'Samurai',
  jigsaw:   'Jigsaw',
  daily:    'Daily',
  endless:  'Endless',
}

const MODE_COLORS: Record<GameMode, string> = {
  classic:  '#00d4ff',
  killer:   '#ff0099',
  hyper:    '#00ff87',
  diagonal: '#9d00ff',
  mini:     '#ff6b35',
  samurai:  '#ec4899',
  jigsaw:   '#ffd700',
  daily:    '#f59e0b',
  endless:  '#a78bfa',
}

const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.05 } } },
  item: { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } },
}

export function StatsScreen() {
  const { goBack } = useNavStore()
  const { stats } = useStatsStore()
  const { play } = useAudio()

  const winRate = stats.totalGamesPlayed > 0
    ? Math.round((stats.totalGamesWon / stats.totalGamesPlayed) * 100)
    : 0

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 bg-cyber-grid" />

      <div className="relative flex-1 flex flex-col max-w-lg mx-auto w-full px-4 py-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 mb-6"
        >
          <button
            onClick={() => { play('click'); goBack() }}
            className="p-2 rounded-xl glass cyber-border text-[#00d4ff] hover:bg-[#00d4ff]/10 transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <div>
            <h1 className="text-2xl font-black text-white">Statistics</h1>
            <p className="text-xs text-slate-500">Your performance overview</p>
          </div>
        </motion.div>

        <div className="space-y-4 overflow-y-auto pb-8">
          {/* Global Stats */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-dark rounded-2xl border border-white/10 p-4"
          >
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">Overview</h2>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: <Trophy size={16} />, label: 'Games Won', value: formatNumber(stats.totalGamesWon), color: '#ffd700' },
                { icon: <Target size={16} />, label: 'Win Rate', value: `${winRate}%`, color: '#00ff87' },
                { icon: <Flame size={16} />, label: 'Best Streak', value: String(stats.longestStreak), color: '#ff6b35' },
                { icon: <Clock size={16} />, label: 'Time Played', value: formatTime(stats.totalTimeSpent), color: '#00d4ff' },
                { icon: <Star size={16} />, label: 'Perfect Games', value: formatNumber(stats.perfectGames), color: '#9d00ff' },
                { icon: <Zap size={16} />, label: 'Total Mistakes', value: formatNumber(stats.totalMistakes), color: '#f59e0b' },
              ].map(item => (
                <div key={item.label} className="glass rounded-xl p-3 flex items-center gap-3">
                  <div style={{ color: item.color }}>{item.icon}</div>
                  <div>
                    <div className="text-xs text-slate-500">{item.label}</div>
                    <div className="font-bold text-white text-sm" style={{ color: item.color }}>
                      {item.value}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Daily Streak */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-dark rounded-2xl border border-[#f59e0b]/20 p-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#f59e0b]">Daily Streak</h2>
                <p className="text-xs text-slate-500 mt-0.5">Keep the momentum going!</p>
              </div>
              <div className="text-right">
                <div className="text-4xl font-black text-[#f59e0b]">{stats.dailyStreak}</div>
                <div className="text-xs text-slate-500">days</div>
              </div>
            </div>
          </motion.div>

          {/* Per Mode Stats */}
          <div>
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-3">By Mode</h2>
            {Object.values(stats.byMode).every(s => s.gamesPlayed === 0) ? (
              <div className="glass rounded-xl border border-white/10 p-4 text-center text-xs text-slate-500">
                No games played yet. Start a puzzle to track mode statistics!
              </div>
            ) : (
            <motion.div
              variants={stagger.container}
              initial="hidden"
              animate="show"
              className="space-y-2"
            >
              {(Object.keys(MODE_LABELS) as GameMode[]).map(mode => {
                const s = stats.byMode[mode]
                if (s.gamesPlayed === 0) return null
                const wr = Math.round((s.gamesWon / s.gamesPlayed) * 100)
                const color = MODE_COLORS[mode]

                return (
                  <motion.div
                    key={mode}
                    variants={stagger.item}
                    className="glass rounded-xl border border-white/10 p-3"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-bold text-sm" style={{ color }}>{MODE_LABELS[mode]}</span>
                      <span className="text-xs text-slate-500">{s.gamesPlayed} played</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <span className="text-[#00ff87]">{wr}% win</span>
                      {s.fastestTime > 0 && (
                        <span className="text-[#00d4ff] flex items-center gap-1">
                          <Clock size={10} /> {formatTime(s.fastestTime)}
                        </span>
                      )}
                      <span className="text-[#ff6b35] flex items-center gap-1">
                        <Flame size={10} /> {s.bestStreak}
                      </span>
                    </div>
                    {/* Win rate bar */}
                    <div className="mt-2 h-1 bg-white/5 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{ width: `${wr}%`, backgroundColor: color }}
                      />
                    </div>
                  </motion.div>
                )
              })}
            </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
