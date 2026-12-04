import React from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft } from 'lucide-react'
import { useNavStore } from '@/stores/navStore'
import { useAudio } from '@/hooks/useAudio'
import type { GameMode } from '@/types'
import { clsx } from 'clsx'

interface ModeInfo {
  id: GameMode
  name: string
  description: string
  icon: string
  color: string
  glow: string
  tag?: string
}

const MODES: ModeInfo[] = [
  {
    id: 'classic',
    name: 'Classic',
    description: 'The original Sudoku experience',
    icon: '◼',
    color: '#00d4ff',
    glow: 'rgba(0,212,255,0.3)',
    tag: 'Most Popular',
  },
  {
    id: 'killer',
    name: 'Killer',
    description: 'Cages with sum constraints',
    icon: '🗡',
    color: '#ff0099',
    glow: 'rgba(255,0,153,0.3)',
    tag: 'Challenging',
  },
  {
    id: 'diagonal',
    name: 'Diagonal',
    description: 'Both diagonals must also be unique',
    icon: '✕',
    color: '#9d00ff',
    glow: 'rgba(157,0,255,0.3)',
  },
  {
    id: 'hyper',
    name: 'Hyper',
    description: 'Four extra inner regions',
    icon: '⊞',
    color: '#00ff87',
    glow: 'rgba(0,255,135,0.3)',
  },
  {
    id: 'jigsaw',
    name: 'Jigsaw',
    description: 'Irregular shaped regions',
    icon: '⬡',
    color: '#ffd700',
    glow: 'rgba(255,215,0,0.3)',
  },
  {
    id: 'mini',
    name: 'Mini 4×4',
    description: 'Quick 4×4 puzzles',
    icon: '◻',
    color: '#ff6b35',
    glow: 'rgba(255,107,53,0.3)',
    tag: 'Quick Play',
  },
  {
    id: 'samurai',
    name: 'Samurai',
    description: 'Five overlapping 9×9 grids',
    icon: '⚔',
    color: '#ec4899',
    glow: 'rgba(236,72,153,0.3)',
    tag: 'Mega',
  },
  {
    id: 'daily',
    name: 'Daily Challenge',
    description: 'A new puzzle every day',
    icon: '📅',
    color: '#f59e0b',
    glow: 'rgba(245,158,11,0.3)',
    tag: 'Today',
  },
  {
    id: 'endless',
    name: 'Endless Mode',
    description: 'Infinite puzzles, no stopping',
    icon: '♾',
    color: '#a78bfa',
    glow: 'rgba(167,139,250,0.3)',
  },
]

const stagger = {
  container: { hidden: {} as const, show: { transition: { staggerChildren: 0.04 } } },
  item: {
    hidden: { opacity: 0, y: 16 },
    show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 28 } }
  },
}

export function ModeSelectScreen() {
  const { navigate, goBack, setPendingMode } = useNavStore()
  const { play } = useAudio()

  function handleSelect(mode: GameMode) {
    play('click')
    setPendingMode(mode)
    if (mode === 'daily') {
      navigate('daily')
    } else {
      navigate('difficulty-select')
    }
  }

  return (
    <div className="flex flex-col min-h-screen overflow-hidden relative">
      {/* Background */}
      <div className="absolute inset-0 bg-cyber-grid" />
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-64 bg-gradient-to-b from-[#00d4ff]/5 to-transparent pointer-events-none" />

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
            <h1 className="text-2xl font-black text-white">Game Modes</h1>
            <p className="text-xs text-slate-500">Choose your challenge</p>
          </div>
        </motion.div>

        {/* Mode grid */}
        <motion.div
          variants={stagger.container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 gap-3 flex-1 overflow-y-auto pb-4"
        >
          {MODES.map(mode => (
            <motion.div key={mode.id} variants={stagger.item}>
              <button
                onClick={() => handleSelect(mode.id)}
                className={clsx(
                  'w-full glass-dark rounded-2xl border border-white/10 p-4',
                  'flex items-center gap-4',
                  'hover:border-opacity-60 transition-all duration-200',
                  'group text-left'
                )}
                style={{
                  '--hover-color': mode.color,
                } as React.CSSProperties}
                onMouseEnter={e => {
                  const t = e.currentTarget
                  t.style.borderColor = mode.color + '50'
                  t.style.boxShadow = `0 0 20px ${mode.glow}`
                  t.style.backgroundColor = mode.color + '08'
                }}
                onMouseLeave={e => {
                  const t = e.currentTarget
                  t.style.borderColor = ''
                  t.style.boxShadow = ''
                  t.style.backgroundColor = ''
                }}
              >
                {/* Icon */}
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0 transition-transform group-hover:scale-110"
                  style={{ backgroundColor: mode.color + '15', border: `1px solid ${mode.color}30` }}
                >
                  <span style={{ color: mode.color }}>{mode.icon}</span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-white text-sm">{mode.name}</span>
                    {mode.tag && (
                      <span
                        className="text-[0.55rem] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full"
                        style={{ backgroundColor: mode.color + '20', color: mode.color }}
                      >
                        {mode.tag}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{mode.description}</p>
                </div>

                {/* Arrow */}
                <ChevronLeft
                  size={16}
                  className="rotate-180 text-slate-600 group-hover:text-white transition-colors flex-shrink-0"
                />
              </button>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  )
}
