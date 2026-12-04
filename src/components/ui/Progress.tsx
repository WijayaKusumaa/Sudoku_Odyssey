import React from 'react'
import { clsx } from 'clsx'

interface ProgressBarProps {
  value: number      // 0-100
  max?: number
  color?: 'blue' | 'purple' | 'green' | 'gold' | 'pink'
  size?: 'xs' | 'sm' | 'md' | 'lg'
  label?: string
  showValue?: boolean
  animated?: boolean
  className?: string
}

const colorMap = {
  blue:   'bg-[#00d4ff]',
  purple: 'bg-[#9d00ff]',
  green:  'bg-[#00ff87]',
  gold:   'bg-[#ffd700]',
  pink:   'bg-[#ff0099]',
}

const glowMap = {
  blue:   'shadow-[0_0_8px_rgba(0,212,255,0.6)]',
  purple: 'shadow-[0_0_8px_rgba(157,0,255,0.6)]',
  green:  'shadow-[0_0_8px_rgba(0,255,135,0.6)]',
  gold:   'shadow-[0_0_8px_rgba(255,215,0,0.6)]',
  pink:   'shadow-[0_0_8px_rgba(255,0,153,0.6)]',
}

const heightMap = {
  xs: 'h-1',
  sm: 'h-1.5',
  md: 'h-2',
  lg: 'h-3',
}

export function ProgressBar({
  value,
  max = 100,
  color = 'blue',
  size = 'md',
  label,
  showValue,
  animated = true,
  className,
}: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100))

  return (
    <div className={clsx('w-full', className)}>
      {(label || showValue) && (
        <div className="flex justify-between items-center mb-1 text-xs text-slate-400">
          {label && <span>{label}</span>}
          {showValue && <span>{Math.round(pct)}%</span>}
        </div>
      )}
      <div className={clsx('w-full bg-white/5 rounded-full overflow-hidden', heightMap[size])}>
        <div
          className={clsx(
            'h-full rounded-full transition-all duration-500 ease-out',
            colorMap[color],
            glowMap[color],
            animated && 'animate-shimmer'
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

// ─── XP Progress Bar ──────────────────────────────────────────

interface XPBarProps {
  xp: number
  nextLevelXP: number
  level: number
}

export function XPBar({ xp, nextLevelXP, level }: XPBarProps) {
  return (
    <div className="w-full space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-[#9d00ff] font-mono font-bold">LV {level}</span>
        <span className="text-slate-400">{xp} / {nextLevelXP} XP</span>
      </div>
      <ProgressBar value={xp} max={nextLevelXP} color="purple" size="sm" />
    </div>
  )
}
