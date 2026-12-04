import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, Volume2, Music, Zap, Eye, Clock, Vibrate, FileText, ChevronDown, ChevronUp } from 'lucide-react'
import { useNavStore } from '@/stores/navStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { useAudio } from '@/hooks/useAudio'
import type { Theme, AnimationSpeed } from '@/types'
import { clsx } from 'clsx'

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!value)}
      className={clsx(
        'w-12 h-6 rounded-full transition-all duration-300 relative flex-shrink-0',
        value ? 'bg-[#00d4ff]' : 'bg-white/10'
      )}
      style={value ? { boxShadow: '0 0 10px rgba(0,212,255,0.4)' } : {}}
    >
      <motion.div
        animate={{ x: value ? 24 : 2 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
        className="absolute top-1 w-4 h-4 rounded-full bg-white shadow-lg"
      />
    </button>
  )
}

function SegmentControl<T extends string>({
  value, onChange, options
}: {
  value: T
  onChange: (v: T) => void
  options: { id: T; label: string }[]
}) {
  return (
    <div className="flex glass rounded-xl p-1 gap-1">
      {options.map(opt => (
        <button
          key={opt.id}
          onClick={() => onChange(opt.id)}
          className={clsx(
            'flex-1 py-1.5 rounded-lg text-xs font-medium transition-all',
            value === opt.id
              ? 'bg-[#00d4ff]/20 text-[#00d4ff] border border-[#00d4ff]/40'
              : 'text-slate-400 hover:text-white'
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

export function SettingsScreen() {
  const { goBack } = useNavStore()
  const { settings, updateSetting } = useSettingsStore()
  const { play } = useAudio()
  const [showLicense, setShowLicense] = useState(false)

  function update<K extends keyof typeof settings>(key: K, value: typeof settings[K]) {
    updateSetting(key, value)
    play('click')
  }

  const themes: { id: Theme; label: string }[] = [
    { id: 'dark', label: 'Dark' },
    { id: 'cyber', label: 'Cyber' },
    { id: 'light', label: 'Light' },
  ]

  const speeds: { id: AnimationSpeed; label: string }[] = [
    { id: 'slow', label: 'Slow' },
    { id: 'normal', label: 'Normal' },
    { id: 'fast', label: 'Fast' },
    { id: 'off', label: 'Off' },
  ]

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
          <h1 className="text-2xl font-black text-white">Settings</h1>
        </motion.div>

        <div className="space-y-4 overflow-y-auto pb-8">
          {/* Appearance */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-dark rounded-2xl border border-white/10 p-4 space-y-4"
          >
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Appearance</h2>

            <div>
              <div className="text-sm text-white mb-2">Theme</div>
              <SegmentControl value={settings.theme} onChange={v => update('theme', v)} options={themes} />
            </div>

            <div>
              <div className="text-sm text-white mb-2">Animation Speed</div>
              <SegmentControl value={settings.animationSpeed} onChange={v => update('animationSpeed', v)} options={speeds} />
            </div>
          </motion.div>

          {/* Audio */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="glass-dark rounded-2xl border border-white/10 p-4 space-y-4"
          >
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Audio</h2>

            {[
              { key: 'soundEnabled' as const, label: 'Sound Effects', icon: <Volume2 size={16} /> },
              { key: 'musicEnabled' as const, label: 'Background Music', icon: <Music size={16} /> },
            ].map(item => (
              <div key={item.key} className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-300">
                  {item.icon}
                  <span className="text-sm">{item.label}</span>
                </div>
                <Toggle value={settings[item.key]} onChange={v => update(item.key, v)} />
              </div>
            ))}
          </motion.div>

          {/* Gameplay */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-dark rounded-2xl border border-white/10 p-4 space-y-4"
          >
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Gameplay</h2>

            {[
              { key: 'highlightSameNumbers' as const, label: 'Highlight Same Numbers', icon: <Eye size={16} /> },
              { key: 'highlightErrors' as const, label: 'Show Errors', icon: <Zap size={16} /> },
              { key: 'autoRemoveNotes' as const, label: 'Auto Remove Notes', icon: <Eye size={16} /> },
              { key: 'showTimer' as const, label: 'Show Timer', icon: <Clock size={16} /> },
              { key: 'vibration' as const, label: 'Haptic Feedback', icon: <Vibrate size={16} /> },
            ].map(item => (
              <div key={item.key} className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-300">
                  {item.icon}
                  <span className="text-sm">{item.label}</span>
                </div>
                <Toggle value={settings[item.key]} onChange={v => update(item.key, v)} />
              </div>
            ))}
          </motion.div>

          {/* About & License */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="glass-dark rounded-2xl border border-white/10 p-4"
          >
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">About & Legal</h2>
            <div className="text-center space-y-2">
              <div className="text-lg font-black gradient-cyber-text">Sudoku Odyssey</div>
              <div className="text-xs text-slate-500">Version 1.0.0</div>
              <div className="text-xs text-slate-400 pt-1">
                © {new Date().getFullYear()} Wijaya Kusuma. All rights reserved.
              </div>

              <div className="pt-2 border-t border-white/5">
                <button
                  onClick={() => { play('click'); setShowLicense(!showLicense) }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass border border-[#00d4ff]/20 text-[#00d4ff] hover:bg-[#00d4ff]/10 text-xs transition-colors"
                >
                  <FileText size={14} />
                  <span>MIT License Details</span>
                  {showLicense ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              </div>

              <AnimatePresence>
                {showLicense && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden text-left"
                  >
                    <div className="mt-3 p-3 glass rounded-xl border border-white/10 text-[11px] font-mono text-slate-400 leading-relaxed max-h-48 overflow-y-auto space-y-2">
                      <p className="font-bold text-slate-300">MIT License</p>
                      <p>Copyright (c) 2026 Wijaya Kusuma</p>
                      <p>
                        Permission is hereby granted, free of charge, to any person obtaining a copy
                        of this software and associated documentation files (the &quot;Software&quot;), to deal
                        in the Software without restriction, including without limitation the rights
                        to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
                        copies of the Software.
                      </p>
                      <p>
                        THE SOFTWARE IS PROVIDED &quot;AS IS&quot;, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
