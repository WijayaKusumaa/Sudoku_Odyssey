import { motion } from 'framer-motion'
import { clsx } from 'clsx'
import { Undo2, Redo2, Eraser, PencilLine, Lightbulb, NotebookPen } from 'lucide-react'
import { useGameStore } from '@/stores/gameStore'
import { useAudio, vibrate } from '@/hooks/useAudio'

export function ToolBar() {
  const { game, undo, redo, eraseCell, setMode, applyHint, autoFillNotes } = useGameStore()
  const { play } = useAudio()

  if (!game) return null

  const isNotes = game.selectionMode === 'notes'
  const canUndo = game.history.length > 0
  const canRedo = game.future.length > 0
  const hasHints = game.hints > 0

  const selected = game.selected
  const selectedNotes = selected !== null ? game.notes[selected] : undefined
  const canErase =
    selected !== null &&
    game.puzzle.givens[selected] === 0 &&
    (game.board[selected] !== 0 || (selectedNotes instanceof Set && selectedNotes.size > 0))

  function handleUndo() {
    if (undo()) play('undo')
  }
  function handleRedo() {
    if (redo()) play('undo')
  }
  function handleErase() {
    if (eraseCell()) {
      play('erase')
      vibrate(8)
    }
  }
  function handleToggleNotes() {
    play('note_toggle')
    setMode(isNotes ? 'normal' : 'notes')
  }
  function handleHint() {
    if (!hasHints) return
    if (applyHint()) {
      play('hint')
      vibrate(15)
    }
  }
  function handleAutoNotes() {
    play('click')
    autoFillNotes()
  }

  const tools = [
    {
      id: 'undo',
      icon: <Undo2 size={18} />,
      label: 'Undo',
      onClick: handleUndo,
      disabled: !canUndo,
      active: false,
    },
    {
      id: 'redo',
      icon: <Redo2 size={18} />,
      label: 'Redo',
      onClick: handleRedo,
      disabled: !canRedo,
      active: false,
    },
    {
      id: 'erase',
      icon: <Eraser size={18} />,
      label: 'Erase',
      onClick: handleErase,
      disabled: !canErase,
      active: false,
    },
    {
      id: 'notes',
      icon: <PencilLine size={18} />,
      label: isNotes ? 'Notes ON' : 'Notes',
      onClick: handleToggleNotes,
      disabled: false,
      active: isNotes,
    },
    {
      id: 'auto-notes',
      icon: <NotebookPen size={18} />,
      label: 'Auto',
      onClick: handleAutoNotes,
      disabled: false,
      active: false,
    },
    {
      id: 'hint',
      icon: <Lightbulb size={18} />,
      label: `Hint (${game.hints})`,
      onClick: handleHint,
      disabled: !hasHints,
      active: false,
      glow: hasHints,
    },
  ]

  return (
    <div className="grid grid-cols-6 gap-2">
      {tools.map(tool => (
        <motion.button
          key={tool.id}
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
          onClick={tool.onClick}
          disabled={tool.disabled}
          aria-label={tool.label}
          title={tool.label}
          className={clsx(
            'flex flex-col items-center justify-center gap-1',
            'py-2 rounded-xl transition-all duration-200',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00d4ff]/50',
            'text-xs font-medium',
            tool.disabled
              ? 'opacity-30 cursor-not-allowed glass text-slate-500'
              : tool.active
              ? 'bg-[#9d00ff]/20 border border-[#9d00ff]/60 text-[#9d00ff]'
              : tool.id === 'hint' && tool.glow
              ? 'glass border border-[#ffd700]/40 text-[#ffd700] hover:bg-[#ffd700]/10'
              : 'glass cyber-border text-slate-300 hover:text-white hover:border-[#00d4ff]/40'
          )}
          style={
            tool.active
              ? { boxShadow: '0 0 12px rgba(157,0,255,0.3)' }
              : tool.id === 'hint' && tool.glow
              ? { boxShadow: '0 0 10px rgba(255,215,0,0.2)' }
              : undefined
          }
        >
          {tool.icon}
          <span className="text-[0.6rem] leading-none">{tool.label}</span>
        </motion.button>
      ))}
    </div>
  )
}
