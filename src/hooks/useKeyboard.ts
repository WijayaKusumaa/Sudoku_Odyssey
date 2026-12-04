import { useEffect } from 'react'
import { useGameStore } from '@/stores/gameStore'
import { useNavStore } from '@/stores/navStore'
import { useAudio, vibrate } from '@/hooks/useAudio'
import { MINI_CELLS } from '@/core/sudoku/solver'

export function useKeyboard() {
  const { game, selectCell, placeNumber, eraseCell, toggleNote, setMode, undo, redo, pause, resume } = useGameStore()
  const { navigate } = useNavStore()
  const { play } = useAudio()

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (!game || game.isComplete || game.isFailed) return

      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return

      if (e.key === 'Escape') {
        if (game.isPaused) {
          play('click')
          resume()
          navigate('game')
        } else {
          play('pause')
          pause()
          navigate('pause')
        }
        return
      }

      if (game.isPaused) return

      const { selected, puzzle } = game
      const isMini = puzzle.mode === 'mini'
      const maxDigit = isMini ? 4 : 9
      const maxRow = isMini ? 3 : 8
      const maxCol = isMini ? 3 : 8

      switch (e.key) {
        case '1': case '2': case '3': case '4': case '5':
        case '6': case '7': case '8': case '9': {
          const num = parseInt(e.key, 10)
          if (num > maxDigit) break
          if (game.selectionMode === 'notes') {
            if (toggleNote(num)) {
              play('note_toggle')
              vibrate(8)
            }
          } else {
            const outcome = placeNumber(num)
            if (outcome === 'combo') {
              play('combo')
              vibrate([10, 30, 15])
            } else if (outcome === 'correct') {
              play('number_correct')
              vibrate(12)
            } else if (outcome === 'error') {
              play('number_error')
              vibrate([30, 40, 30])
            }
          }
          break
        }

        case 'Backspace':
        case 'Delete':
        case '0':
          if (eraseCell()) {
            play('erase')
            vibrate(8)
          }
          break

        case 'ArrowUp':
          e.preventDefault()
          if (selected === null) {
            selectCell(0)
          } else if (Math.floor(selected / 9) > 0) {
            selectCell(selected - 9)
          }
          break

        case 'ArrowDown':
          e.preventDefault()
          if (selected === null) {
            selectCell(0)
          } else if (Math.floor(selected / 9) < maxRow) {
            selectCell(selected + 9)
          }
          break

        case 'ArrowLeft':
          e.preventDefault()
          if (selected === null) {
            selectCell(0)
          } else if (selected % 9 > 0) {
            selectCell(selected - 1)
          }
          break

        case 'ArrowRight':
          e.preventDefault()
          if (selected === null) {
            selectCell(0)
          } else if (selected % 9 < maxCol) {
            selectCell(selected + 1)
          }
          break

        case 'n':
        case 'N':
          play('note_toggle')
          setMode(game.selectionMode === 'notes' ? 'normal' : 'notes')
          break

        case 'z':
        case 'Z':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault()
            if (e.shiftKey) {
              if (redo()) play('undo')
            } else {
              if (undo()) play('undo')
            }
          }
          break

        case 'y':
        case 'Y':
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault()
            if (redo()) play('undo')
          }
          break

        case 'Tab': {
          e.preventDefault()
          if (isMini) {
            if (selected === null) { selectCell(0); break }
            const pos = MINI_CELLS.indexOf(selected)
            const currentPos = pos === -1 ? 0 : pos
            const nextPos = e.shiftKey
              ? (currentPos - 1 + MINI_CELLS.length) % MINI_CELLS.length
              : (currentPos + 1) % MINI_CELLS.length
            selectCell(MINI_CELLS[nextPos])
          } else {
            if (selected === null) { selectCell(0); break }
            const next = e.shiftKey
              ? (selected - 1 + 81) % 81
              : (selected + 1) % 81
            selectCell(next)
          }
          break
        }
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [game, selectCell, placeNumber, eraseCell, toggleNote, setMode, undo, redo, pause, resume, navigate, play])
}
