import React from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft, Trophy, Star, Zap, Target, Clock, Flame } from 'lucide-react'
import { useNavStore } from '@/stores/navStore'
import { useProgressStore, getRankForLevel, RANKS } from '@/stores/progressStore'
import { useStatsStore } from '@/stores/statsStore'
import { useAchievementStore } from '@/stores/achievementStore'
import { useAudio } from '@/hooks/useAudio'
import { XPBar } from '@/components/ui/Progress'
import { formatTime, formatNumber } from '@/utils/formatting'
import { clsx } from 'clsx'

export function ProfileScreen() {
  const { goBack } = useNavStore()
  const { progress } = useProgressStore()
  const { stats } = useStatsStore()
  const { states } = useAchievementStore()
  const { play } = useAudio()

  const rank = getRankForLevel(progress.level)
  const unlockedAchievements = states.filter(s => s.unlocked).length
  const winRate = stats.totalGamesPlayed > 0
    ? Math.round((stats.totalGamesWon / stats.totalGamesPlayed) * 100)
    : 0

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 bg-cyber-grid" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 rounded-full"
        style={{ background: `radial-gradient(circle, ${rank.glowColor} 0%, transparent 70%)` }}
      />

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
          <h1 className="text-2xl font-black text-white">Profile</h1>
        </motion.div>

        <div className="space-y-4 overflow-y-auto pb-8">
          {/* Rank Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="glass-dark rounded-3xl border p-6 text-center"
            style={{ borderColor: rank.color + '40', boxShadow: `0 0 40px ${rank.glowColor}` }}
          >
            {/* Rank icon */}
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              className="text-7xl mb-3"
              style={{ color: rank.color, textShadow: `0 0 20px ${rank.color}` }}
            >
              {rank.icon}
            </motion.div>

            <div className="text-3xl font-black mb-1" style={{ color: rank.color }}>
              {rank.label}
            </div>
            <div className="text-slate-500 text-sm mb-4">Level {progress.level} Sudoku Solver</div>

            <XPBar xp={progress.xp} nextLevelXP={progress.nextLevelXP} level={progress.level} />

            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="glass rounded-xl p-2.5 text-center">
                <div className="text-lg font-black text-[#ffd700]">{progress.stars}</div>
                <div className="text-xs text-slate-500">Stars</div>
              </div>
              <div className="glass rounded-xl p-2.5 text-center">
                <div className="text-lg font-black text-[#00ff87]">{progress.coins}</div>
                <div className="text-xs text-slate-500">Coins</div>
              </div>
              <div className="glass rounded-xl p-2.5 text-center">
                <div className="text-lg font-black text-[#9d00ff]">{unlockedAchievements}</div>
                <div className="text-xs text-slate-500">Badges</div>
              </div>
            </div>
          </motion.div>

          {/* Key Stats */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-dark rounded-2xl border border-white/10 p-4"
          >
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Career Stats</h2>
            <div className="space-y-2">
              {[
                { label: 'Games Won', value: formatNumber(stats.totalGamesWon), icon: <Trophy size={14} />, color: '#ffd700' },
                { label: 'Win Rate', value: `${winRate}%`, icon: <Target size={14} />, color: '#00ff87' },
                { label: 'Best Streak', value: `${stats.longestStreak} games`, icon: <Flame size={14} />, color: '#ff6b35' },
                { label: 'Total Time', value: formatTime(stats.totalTimeSpent), icon: <Clock size={14} />, color: '#00d4ff' },
                { label: 'Perfect Games', value: formatNumber(stats.perfectGames), icon: <Star size={14} />, color: '#9d00ff' },
                { label: 'Daily Streak', value: `${stats.dailyStreak} days`, icon: <Zap size={14} />, color: '#f59e0b' },
              ].map(item => (
                <div key={item.label} className="flex items-center justify-between py-1.5 border-b border-white/5 last:border-0">
                  <div className="flex items-center gap-2 text-slate-400" style={{ color: item.color }}>
                    {item.icon}
                    <span className="text-sm text-slate-400">{item.label}</span>
                  </div>
                  <span className="font-bold text-sm text-white">{item.value}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Rank progression */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-dark rounded-2xl border border-white/10 p-4"
          >
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Rank Road</h2>
            <div className="space-y-2">
              {RANKS.map((r) => {
                const isCurrent = r.tier === rank.tier
                const isPast = progress.level > r.maxLevel

                return (
                  <div
                    key={r.tier}
                    className={clsx(
                      'flex items-center gap-3 p-2.5 rounded-xl transition-all',
                      isCurrent ? 'border' : 'opacity-40',
                    )}
                    style={isCurrent ? { borderColor: r.color + '40', backgroundColor: r.color + '08' } : {}}
                  >
                    <span className="text-xl" style={{ color: r.color }}>{r.icon}</span>
                    <div className="flex-1">
                      <div className="text-sm font-bold" style={{ color: isCurrent ? r.color : undefined }}>
                        {r.label}
                      </div>
                      <div className="text-xs text-slate-600">Lv. {r.minLevel}–{r.maxLevel === 999 ? '∞' : r.maxLevel}</div>
                    </div>
                    {isPast && <span className="text-xs text-[#00ff87]">✓</span>}
                    {isCurrent && <span className="text-xs font-bold" style={{ color: r.color }}>YOU</span>}
                  </div>
                )
              })}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
