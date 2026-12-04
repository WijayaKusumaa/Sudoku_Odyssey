import { useEffect, useRef } from 'react'
import { useGameStore } from '@/stores/gameStore'

export function useTimer() {
  const tick = useGameStore(s => s.tick)
  const game = useGameStore(s => s.game)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const isRunning = Boolean(game && !game.isPaused && !game.isComplete && !game.isFailed)

  useEffect(() => {
    if (!isRunning) {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
      return
    }

    intervalRef.current = setInterval(tick, 1000)
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [isRunning, tick])

  return game?.elapsedSeconds ?? 0
}
