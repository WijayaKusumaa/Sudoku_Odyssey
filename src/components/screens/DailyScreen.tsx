import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft, Clock, Star, Zap, Trophy } from 'lucide-react'
import { useNavStore } from '@/stores/navStore'
import { useGameStore } from '@/stores/gameStore'
import { useStatsStore } from '@/stores/statsStore'
import { useAudio } from '@/hooks/useAudio'
import { generateDailyPuzzle } from '@/core/sudoku/generator'
import { todayString, formatLocalDate, formatTime } from '@/utils/formatting'

export function DailyScreen() {
  const { navigate, goBack } = useNavStore()
  const { startGame } = useGameStore()
  const { stats } = useStatsStore()
  const { play } = useAudio()

  const today = todayString()
  const alreadyDoneToday = stats.lastDailyAt === today
  const completedDates = new Set(stats.dailyCompletedDates ?? [])
  if (alreadyDoneToday) completedDates.add(today)

  const puzzle = useMemo(() => generateDailyPuzzle(today), [today])

  function handlePlay() {
    play('click')
    startGame(puzzle)
    navigate('game')
  }

  const dayOfWeek = new Date().toLocaleDateString('en-US', { weekday: 'long' })
  const fullDate = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 bg-cyber-grid" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-64 bg-gradient-to-b from-[#f59e0b]/5 to-transparent pointer-events-none" />

      <div className="relative flex-1 flex flex-col items-center justify-center max-w-sm mx-auto w-full px-6 gap-6 py-8">
        {/* Back */}
        <div className="absolute top-6 left-6">
          <button
            onClick={() => { play('click'); goBack() }}
            className="p-2 rounded-xl glass border border-[#f59e0b]/30 text-[#f59e0b] hover:bg-[#f59e0b]/10 transition-colors"
          >
            <ChevronLeft size={20} />
          </button>
        </div>

        {/* Calendar icon */}
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', damping: 15, stiffness: 200 }}
          className="flex flex-col items-center gap-2"
        >
          <motion.div
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 3, repeat: Infinity }}
            className="text-6xl"
          >
            📅
          </motion.div>
          <div className="text-center">
            <div className="text-xs text-[#f59e0b] uppercase tracking-widest font-bold">Daily Challenge</div>
            <h1 className="text-3xl font-black text-white mt-1">{dayOfWeek}</h1>
            <p className="text-slate-400 text-sm">{fullDate}</p>
          </div>
        </motion.div>

        {/* Puzzle info card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="w-full glass-dark rounded-2xl border border-[#f59e0b]/20 p-5"
          style={{ boxShadow: '0 0 30px rgba(245,158,11,0.1)' }}
        >
          <div className="text-center mb-4">
            <div className="text-xs text-slate-500 uppercase tracking-wider">Today's Puzzle</div>
            <div className="text-2xl font-black text-[#f59e0b] capitalize mt-1">{puzzle.difficulty}</div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="glass rounded-xl p-3 text-center">
              <Clock size={14} className="text-[#00d4ff] mx-auto mb-1" />
              <div className="text-xs text-slate-500">Est. Time</div>
              <div className="text-sm font-bold text-white">{formatTime(puzzle.estimatedTime ?? 600)}</div>
            </div>
            <div className="glass rounded-xl p-3 text-center">
              <Star size={14} className="text-[#ffd700] mx-auto mb-1" />
              <div className="text-xs text-slate-500">Daily Streak</div>
              <div className="text-sm font-bold text-[#ffd700]">{stats.dailyStreak} days</div>
            </div>
          </div>
        </motion.div>

        {/* Already completed */}
        {alreadyDoneToday && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="w-full glass rounded-xl border border-[#00ff87]/30 p-3 flex items-center gap-2"
          >
            <Trophy size={16} className="text-[#00ff87]" />
            <span className="text-sm text-[#00ff87] font-bold">Completed today! Come back tomorrow.</span>
          </motion.div>
        )}

        {/* Action */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="w-full"
        >
          <button
            onClick={handlePlay}
            className="w-full py-4 rounded-2xl font-bold text-lg text-black flex items-center justify-center gap-3 transition-all"
            style={{
              background: 'linear-gradient(135deg, #f59e0b, #ff6b35)',
              boxShadow: '0 0 30px rgba(245,158,11,0.4)',
            }}
          >
            <Zap size={20} className="fill-black" />
            {alreadyDoneToday ? 'Play Again' : "Start Today's Puzzle"}
          </button>
        </motion.div>

        {/* Streak history preview */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="w-full"
        >
          <div className="text-xs text-slate-500 uppercase tracking-widest text-center mb-2">Last 7 Days</div>
          <div className="flex justify-center gap-2">
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date()
              d.setDate(d.getDate() - (6 - i))
              const dateStr = formatLocalDate(d)
              const isToday = dateStr === today
              const isDone = completedDates.has(dateStr)
              return (
                <div
                  key={i}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold transition-all"
                  style={{
                    backgroundColor: isDone || (isToday && alreadyDoneToday)
                      ? 'rgba(245,158,11,0.3)'
                      : isToday
                      ? 'rgba(255,255,255,0.05)'
                      : 'rgba(255,255,255,0.03)',
                    border: isToday ? '1px solid rgba(245,158,11,0.5)' : '1px solid rgba(255,255,255,0.08)',
                    color: isToday ? '#f59e0b' : '#64748b',
                  }}
                >
                  {d.getDate()}
                </div>
              )
            })}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
