import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAchievementStore, ACHIEVEMENTS } from '@/stores/achievementStore'
import { useAudio } from '@/hooks/useAudio'

export function AchievementToast() {
  const { notifications, dismissNotification } = useAchievementStore()
  const { play } = useAudio()

  const currentId = notifications[0]
  const achievement = currentId
    ? ACHIEVEMENTS.find(a => a.id === currentId)
    : null

  useEffect(() => {
    if (achievement) {
      play('achievement_unlock')
      const t = setTimeout(() => dismissNotification(currentId), 4000)
      return () => clearTimeout(t)
    }
  }, [currentId, achievement, play, dismissNotification])

  return (
    <div className="fixed top-4 right-4 z-[100] pointer-events-none">
      <AnimatePresence mode="wait">
        {achievement && (
          <motion.div
            key={currentId}
            initial={{ opacity: 0, x: 80, scale: 0.8 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 80, scale: 0.8 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className="pointer-events-auto"
          >
            <div className="glass-dark rounded-2xl border border-[#ffd700]/30 p-4 flex items-center gap-3 max-w-xs"
              style={{ boxShadow: '0 0 30px rgba(255,215,0,0.2)' }}>
              {/* Icon */}
              <div className="text-3xl">{achievement.icon}</div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="text-[0.6rem] uppercase tracking-widest text-[#ffd700] font-bold mb-0.5">
                  Achievement Unlocked!
                </div>
                <div className="text-sm font-bold text-white leading-tight">{achievement.title}</div>
                <div className="text-xs text-slate-400 leading-tight mt-0.5 truncate">{achievement.description}</div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-[#ffd700] font-mono">+{achievement.xpReward} XP</span>
                  <span className="text-xs text-[#00ff87] font-mono">+{achievement.coinReward} 🪙</span>
                </div>
              </div>

              {/* Glow ring */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                className="absolute inset-0 rounded-2xl pointer-events-none"
                style={{
                  background: 'conic-gradient(from 0deg, rgba(255,215,0,0.3), transparent, rgba(255,215,0,0.3))',
                  mask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                  maskComposite: 'exclude',
                  padding: '1px',
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
