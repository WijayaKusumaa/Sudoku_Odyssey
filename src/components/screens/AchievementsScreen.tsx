import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft, Lock } from 'lucide-react'
import { useNavStore } from '@/stores/navStore'
import { useAchievementStore, ACHIEVEMENTS } from '@/stores/achievementStore'
import { useAudio } from '@/hooks/useAudio'
import type { AchievementCategory } from '@/types'
import { clsx } from 'clsx'

const CATEGORIES: { id: AchievementCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'beginner', label: 'Beginner' },
  { id: 'speed', label: 'Speed' },
  { id: 'streak', label: 'Streak' },
  { id: 'perfection', label: 'Perfect' },
  { id: 'modes', label: 'Modes' },
  { id: 'daily', label: 'Daily' },
  { id: 'progression', label: 'Progress' },
  { id: 'hardcore', label: 'Hardcore' },
]

const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.04 } } },
  item: { hidden: { opacity: 0, scale: 0.9 }, show: { opacity: 1, scale: 1, transition: { type: 'spring' as const, stiffness: 300, damping: 25 } } },
}

export function AchievementsScreen() {
  const { goBack } = useNavStore()
  const { states } = useAchievementStore()
  const { play } = useAudio()
  const [category, setCategory] = useState<AchievementCategory | 'all'>('all')

  const unlockedIds = new Set(states.filter(s => s.unlocked).map(s => s.id))
  const unlockedCount = unlockedIds.size

  const filtered = ACHIEVEMENTS.filter(a => category === 'all' || a.category === category)

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 bg-cyber-grid" />

      <div className="relative flex-1 flex flex-col max-w-lg mx-auto w-full px-4 py-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 mb-4"
        >
          <button
            onClick={() => { play('click'); goBack() }}
            className="p-2 rounded-xl glass cyber-border text-[#00d4ff] hover:bg-[#00d4ff]/10 transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
          <div className="flex-1">
            <h1 className="text-2xl font-black text-white">Achievements</h1>
            <p className="text-xs text-slate-500">
              <span className="text-[#ffd700] font-bold">{unlockedCount}</span> / {ACHIEVEMENTS.length} unlocked
            </p>
          </div>
          <div className="text-4xl font-black gradient-gold-text">{unlockedCount}</div>
        </motion.div>

        {/* Progress bar */}
        <div className="mb-4 h-1.5 bg-white/5 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${(unlockedCount / ACHIEVEMENTS.length) * 100}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="h-full bg-gradient-to-r from-[#ffd700] to-[#ff6b35] rounded-full"
          />
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-4 no-scrollbar">
          {CATEGORIES.map(cat => (
            <button
              key={cat.id}
              onClick={() => { play('click'); setCategory(cat.id) }}
              className={clsx(
                'px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all',
                category === cat.id
                  ? 'bg-[#00d4ff]/20 border border-[#00d4ff]/60 text-[#00d4ff]'
                  : 'glass border border-white/10 text-slate-400 hover:text-white'
              )}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Achievement grid */}
        <motion.div
          key={category}
          variants={stagger.container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-3 overflow-y-auto pb-8"
        >
          {filtered.map(ach => {
            const unlocked = unlockedIds.has(ach.id)
            const state = states.find(s => s.id === ach.id)

            return (
              <motion.div
                key={ach.id}
                variants={stagger.item}
                className={clsx(
                  'glass-dark rounded-2xl border p-4 flex items-center gap-4 transition-all',
                  unlocked
                    ? 'border-[#ffd700]/30'
                    : 'border-white/5 opacity-60'
                )}
                style={unlocked ? { boxShadow: '0 0 15px rgba(255,215,0,0.1)' } : {}}
              >
                {/* Icon */}
                <div className={clsx(
                  'w-14 h-14 rounded-xl flex items-center justify-center text-3xl flex-shrink-0',
                  unlocked
                    ? 'bg-[#ffd700]/15 border border-[#ffd700]/30'
                    : 'bg-white/5 border border-white/10'
                )}>
                  {unlocked ? ach.icon : <Lock size={20} className="text-slate-600" />}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={clsx('font-bold text-sm', unlocked ? 'text-white' : 'text-slate-500')}>
                      {ach.title}
                    </span>
                    {unlocked && (
                      <span className="text-[0.55rem] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[#ffd700]/20 text-[#ffd700]">
                        ✓ Unlocked
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 leading-tight">{ach.description}</p>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-xs text-[#9d00ff] font-mono">+{ach.xpReward} XP</span>
                    <span className="text-xs text-[#ffd700] font-mono">+{ach.coinReward} 🪙</span>
                    {state?.unlockedAt && (
                      <span className="text-xs text-slate-600">
                        {new Date(state.unlockedAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </motion.div>
      </div>
    </div>
  )
}
