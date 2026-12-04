import { useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx } from 'clsx'
import { useGameStore } from '@/stores/gameStore'
import { useNavStore } from '@/stores/navStore'
import { useProgressStore, XP_REWARDS, COIN_REWARDS } from '@/stores/progressStore'
import { useStatsStore } from '@/stores/statsStore'
import { useAchievementStore, ACHIEVEMENTS } from '@/stores/achievementStore'
import { useKeyboard } from '@/hooks/useKeyboard'
import { useTimer } from '@/hooks/useTimer'
import { useAudio } from '@/hooks/useAudio'
import { SudokuBoard } from '@/components/board/SudokuBoard'
import { GameHeader } from '@/components/game/GameHeader'
import { NumberPad } from '@/components/game/NumberPad'
import { ToolBar } from '@/components/game/ToolBar'
import { ConfettiCannon } from '@/components/effects/ConfettiCannon'
import { getPuzzleForMode } from '@/core/sudoku/generator'

const SAMURAI_GRID_LAYOUT = [
  { index: 1, label: 'TL', col: 1, row: 1 },
  { index: 2, label: 'TR', col: 3, row: 1 },
  { index: 0, label: 'Center', col: 2, row: 2 },
  { index: 3, label: 'BL', col: 1, row: 3 },
  { index: 4, label: 'BR', col: 3, row: 3 },
]

export function GameScreen() {
  const { game, startGame, switchSamuraiGrid, markResultRecorded } = useGameStore()
  const { navigate } = useNavStore()
  const { addXP, addCoins, addStars } = useProgressStore()
  const { recordGame, recordDailyComplete } = useStatsStore()
  const { checkAchievements } = useAchievementStore()
  const { play } = useAudio()

  useKeyboard()
  useTimer()

  const isComplete = game?.isComplete ?? false
  const isFailed = game?.isFailed ?? false
  const resultRecorded = game?.resultRecorded ?? false

  useEffect(() => {
    if (!game || !isComplete) return

    if (!resultRecorded) {
      markResultRecorded()
      play('puzzle_complete')

      const difficulty = game.puzzle.difficulty
      const mode = game.puzzle.mode
      const starsEarned = game.errors === 0 && game.hints === 3 ? 3 : game.errors <= 2 ? 2 : 1

      const xp = XP_REWARDS[difficulty]
      const coins = COIN_REWARDS[difficulty]
      const { levelsGained } = addXP(xp)
      addCoins(coins)
      addStars(starsEarned)

      if (levelsGained > 0) play('level_up')

      recordGame({
        mode,
        difficulty,
        won: true,
        time: game.elapsedSeconds,
        hints: 3 - game.hints,
        mistakes: game.errors,
      })

      if (mode === 'daily') recordDailyComplete()

      const freshStats = useStatsStore.getState().stats
      const freshProgress = useProgressStore.getState().progress
      const newlyUnlocked = checkAchievements(freshStats, freshProgress)
      for (const achId of newlyUnlocked) {
        const def = ACHIEVEMENTS.find(a => a.id === achId)
        if (def) {
          if (def.xpReward > 0) addXP(def.xpReward)
          if (def.coinReward > 0) addCoins(def.coinReward)
        }
      }
    }

    const t = setTimeout(() => navigate('completion'), 2000)
    return () => clearTimeout(t)
  }, [
    isComplete,
    resultRecorded,
    game,
    markResultRecorded,
    play,
    addXP,
    addCoins,
    addStars,
    recordGame,
    recordDailyComplete,
    checkAchievements,
    navigate,
  ])

  useEffect(() => {
    if (!game || !isFailed || resultRecorded) return
    markResultRecorded()
    play('number_error')
    recordGame({
      mode: game.puzzle.mode,
      difficulty: game.puzzle.difficulty,
      won: false,
      time: game.elapsedSeconds,
      hints: 3 - game.hints,
      mistakes: game.errors,
    })
  }, [isFailed, resultRecorded, game, markResultRecorded, play, recordGame])

  if (!game) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <button
          onClick={() => navigate('home')}
          className="text-[#00d4ff] glass cyber-border px-6 py-3 rounded-xl"
        >
          Go Home
        </button>
      </div>
    )
  }

  const isMini = game.puzzle.mode === 'mini'
  const isSamurai = game.puzzle.mode === 'samurai' && Boolean(game.samuraiBoards)
  const activeGrid = game.activeGrid ?? 0

  function handleRetry() {
    if (!game) return
    play('click')
    const freshPuzzle = getPuzzleForMode(game.puzzle.mode, game.puzzle.difficulty)
    startGame(freshPuzzle, game.maxErrors)
  }

  return (
    <div className="flex flex-col min-h-screen relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-cyber-grid" />
      <div className="absolute top-0 left-0 right-0 h-48 bg-gradient-to-b from-[#00d4ff]/3 to-transparent pointer-events-none" />

      <ConfettiCannon active={isComplete} />

      {/* Failed overlay */}
      <AnimatePresence>
        {isFailed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 z-40 bg-red-950/80 backdrop-blur-sm flex items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', damping: 20 }}
              className="glass-dark rounded-3xl border border-red-500/30 p-8 text-center max-w-sm mx-4"
            >
              <div className="text-5xl mb-4">💀</div>
              <h2 className="text-2xl font-black text-red-400 mb-2">Game Over</h2>
              <p className="text-slate-400 mb-6">Too many mistakes. Better luck next time!</p>
              <div className="flex gap-3">
                <button
                  onClick={() => navigate('home')}
                  className="flex-1 glass rounded-xl py-3 text-slate-300 border border-white/10"
                >
                  Home
                </button>
                <button
                  onClick={handleRetry}
                  className="flex-1 bg-[#00d4ff] text-black rounded-xl py-3 font-bold"
                >
                  Try Again
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative flex-1 flex flex-col max-w-lg mx-auto w-full gap-3 pb-4">
        <GameHeader puzzle={game.puzzle} />

        {/* Samurai 5-grid cross switcher */}
        {isSamurai && game.samuraiBoards && (
          <div className="px-3">
            <div className="glass-dark rounded-xl border border-white/10 p-2 flex items-center justify-between gap-2">
              <div className="text-xs text-slate-400">
                <div className="font-bold text-[#ec4899]">Samurai Grid</div>
                <div className="text-[0.65rem] text-slate-500">Switch between 5 overlapping boards</div>
              </div>
              <div className="grid grid-cols-3 grid-rows-3 gap-1 w-28">
                {SAMURAI_GRID_LAYOUT.map(item => {
                  const boardData = game.samuraiBoards?.[item.index] ?? []
                  const filled = boardData.filter(v => v !== 0).length
                  const isActive = activeGrid === item.index
                  const isSolved = game.puzzle.grids?.[item.index]?.every((v, i) => boardData[i] === v) ?? false
                  return (
                    <button
                      key={item.index}
                      onClick={() => {
                        play('click')
                        switchSamuraiGrid(item.index)
                      }}
                      style={{ gridColumn: item.col, gridRow: item.row }}
                      title={`${item.label}: ${filled}/81`}
                      className={clsx(
                        'rounded text-[0.55rem] font-bold py-1 transition-all border',
                        isActive
                          ? 'bg-[#ec4899]/30 border-[#ec4899] text-white'
                          : isSolved
                          ? 'bg-[#00ff87]/20 border-[#00ff87]/50 text-[#00ff87]'
                          : 'glass border-white/10 text-slate-400 hover:text-white'
                      )}
                    >
                      {item.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Board */}
        <div className="flex-1 flex items-center px-3">
          <SudokuBoard puzzle={game.puzzle} className="w-full" />
        </div>

        {/* Controls */}
        <div className="px-3 space-y-3">
          <NumberPad isMini={isMini} />
          <ToolBar />
        </div>
      </div>
    </div>
  )
}
