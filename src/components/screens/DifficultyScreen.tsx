import React from 'react'
import { motion } from 'framer-motion'
import { ChevronLeft, Clock, Zap, Brain, Flame } from 'lucide-react'
import { useNavStore } from '@/stores/navStore'
import { useGameStore } from '@/stores/gameStore'
import { useAudio } from '@/hooks/useAudio'
import { getPuzzleForMode } from '@/core/sudoku/generator'
import type { Difficulty, GameMode } from '@/types'

interface DifficultyInfo {
  id: Difficulty
  label: string
  description: string
  icon: React.ReactNode
  color: string
  glow: string
  estimatedTime: string
  techniques: string
}

const DIFFICULTIES: DifficultyInfo[] = [
  {
    id: 'beginner',
    label: 'Beginner',
    description: 'Many givens, straightforward logic',
    icon: <Zap size={20} />,
    color: '#00ff87',
    glow: 'rgba(0,255,135,0.3)',
    estimatedTime: '3–5 min',
    techniques: 'Naked Singles only',
  },
  {
    id: 'easy',
    label: 'Easy',
    description: 'Basic solving techniques',
    icon: <Zap size={20} />,
    color: '#00d4ff',
    glow: 'rgba(0,212,255,0.3)',
    estimatedTime: '5–10 min',
    techniques: 'Naked & Hidden Singles',
  },
  {
    id: 'medium',
    label: 'Medium',
    description: 'Intermediate strategies required',
    icon: <Brain size={20} />,
    color: '#a78bfa',
    glow: 'rgba(167,139,250,0.3)',
    estimatedTime: '10–20 min',
    techniques: 'Locked Candidates, Naked Pairs',
  },
  {
    id: 'hard',
    label: 'Hard',
    description: 'Advanced logical deduction',
    icon: <Brain size={20} />,
    color: '#f59e0b',
    glow: 'rgba(245,158,11,0.3)',
    estimatedTime: '20–40 min',
    techniques: 'Hidden Pairs, X-Wing',
  },
  {
    id: 'expert',
    label: 'Expert',
    description: 'Complex multi-step patterns',
    icon: <Flame size={20} />,
    color: '#ff6b35',
    glow: 'rgba(255,107,53,0.3)',
    estimatedTime: '40–80 min',
    techniques: 'Swordfish, Coloring',
  },
  {
    id: 'master',
    label: 'Master',
    description: 'The ultimate mental challenge',
    icon: <Flame size={20} />,
    color: '#ff0099',
    glow: 'rgba(255,0,153,0.3)',
    estimatedTime: '80+ min',
    techniques: 'Advanced Chains',
  },
]

const stagger = {
  container: { hidden: {} as const, show: { transition: { staggerChildren: 0.05 } } },
  item: {
    hidden: { opacity: 0, x: -20 },
    show: { opacity: 1, x: 0, transition: { type: 'spring' as const, stiffness: 300, damping: 28 } }
  },
}

export function DifficultyScreen() {
  const { navigate, goBack, pendingMode, setPendingDifficulty } = useNavStore()
  const { startGame } = useGameStore()
  const { play } = useAudio()

  const mode: GameMode = pendingMode ?? 'classic'

  function handleSelect(diff: Difficulty) {
    play('click')
    setPendingDifficulty(diff)
    // Generate puzzle and start
    const puzzle = getPuzzleForMode(mode, diff)
    startGame(puzzle)
    navigate('game')
  }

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
            <h1 className="text-2xl font-black text-white capitalize">{mode} Sudoku</h1>
            <p className="text-xs text-slate-500">Select your difficulty</p>
          </div>
        </motion.div>

        {/* Difficulty list */}
        <motion.div
          variants={stagger.container}
          initial="hidden"
          animate="show"
          className="space-y-3"
        >
          {DIFFICULTIES.map((diff, idx) => (
            <motion.div key={diff.id} variants={stagger.item}>
              <button
                onClick={() => handleSelect(diff.id)}
                className="w-full glass-dark rounded-2xl border border-white/10 p-4 flex items-center gap-4 text-left transition-all duration-200 group"
                onMouseEnter={e => {
                  const t = e.currentTarget
                  t.style.borderColor = diff.color + '50'
                  t.style.boxShadow = `0 0 20px ${diff.glow}`
                  t.style.backgroundColor = diff.color + '08'
                }}
                onMouseLeave={e => {
                  const t = e.currentTarget
                  t.style.borderColor = ''
                  t.style.boxShadow = ''
                  t.style.backgroundColor = ''
                }}
              >
                {/* Difficulty icon */}
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform"
                  style={{
                    backgroundColor: diff.color + '15',
                    border: `1px solid ${diff.color}30`,
                    color: diff.color,
                    boxShadow: `0 0 12px ${diff.glow}`,
                  }}
                >
                  {diff.icon}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">{diff.label}</span>
                    <span className="text-xs flex items-center gap-0.5 text-slate-500">
                      <Clock size={10} />
                      {diff.estimatedTime}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{diff.description}</p>
                  <p className="text-[0.6rem] text-slate-600 mt-0.5 font-mono">{diff.techniques}</p>
                </div>

                {/* Difficulty bars */}
                <div className="flex flex-col gap-0.5 flex-shrink-0">
                  {Array.from({ length: 6 }, (_, i) => (
                    <div
                      key={i}
                      className="w-1 h-2.5 rounded-full transition-all"
                      style={{
                        backgroundColor: i <= idx ? diff.color : 'rgba(255,255,255,0.1)',
                        boxShadow: i <= idx ? `0 0 4px ${diff.color}` : 'none',
                      }}
                    />
                  ))}
                </div>
              </button>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  )
}
