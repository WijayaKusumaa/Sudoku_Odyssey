import { useCallback } from 'react'
import { useSettingsStore } from '@/stores/settingsStore'
import type { SoundEvent } from '@/types'

// ─────────────────────────────────────────────────────────────
// Procedural audio using Web Audio API
// ─────────────────────────────────────────────────────────────

interface AudioContextRef {
  ctx: AudioContext | null
  masterGain: GainNode | null
  musicGain: GainNode | null
  musicNodes: OscillatorNode[]
}

const audioRef: AudioContextRef = {
  ctx: null,
  masterGain: null,
  musicGain: null,
  musicNodes: [],
}

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext }

function getAudioContext(): AudioContext | null {
  if (!audioRef.ctx) {
    try {
      const AudioCtx = window.AudioContext || (window as WebkitWindow).webkitAudioContext
      if (!AudioCtx) return null
      audioRef.ctx = new AudioCtx()
      audioRef.masterGain = audioRef.ctx.createGain()
      audioRef.masterGain.gain.value = 0.3
      audioRef.masterGain.connect(audioRef.ctx.destination)
    } catch {
      return null
    }
  }
  if (audioRef.ctx.state === 'suspended') {
    audioRef.ctx.resume().catch(() => {})
  }
  return audioRef.ctx
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.3,
  attack = 0.01,
  release = 0.1
) {
  const ctx = getAudioContext()
  if (!ctx || !audioRef.masterGain) return

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.connect(gain)
  gain.connect(audioRef.masterGain)

  osc.type = type
  osc.frequency.setValueAtTime(frequency, ctx.currentTime)

  const safeAttack = Math.min(attack, duration * 0.3)
  const stopTime = ctx.currentTime + Math.max(duration, safeAttack + 0.02)
  const fadeTime = Math.max(ctx.currentTime + safeAttack + 0.01, stopTime - Math.min(release, duration * 0.4))

  gain.gain.setValueAtTime(0.0001, ctx.currentTime)
  gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + safeAttack)
  gain.gain.exponentialRampToValueAtTime(0.001, fadeTime)

  osc.start(ctx.currentTime)
  osc.stop(stopTime)
}

function playChord(frequencies: number[], duration: number, type: OscillatorType = 'sine', volume = 0.15) {
  frequencies.forEach(f => playTone(f, duration, type, volume))
}

// ─────────────────────────────────────────────────────────────
// Ambient background music synth
// ─────────────────────────────────────────────────────────────

export function startAmbientMusic(): void {
  const ctx = getAudioContext()
  if (!ctx || audioRef.musicNodes.length > 0) return

  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 420

  const musicGain = ctx.createGain()
  musicGain.gain.setValueAtTime(0.0001, ctx.currentTime)
  musicGain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 1.5)

  filter.connect(musicGain)
  musicGain.connect(ctx.destination)

  const freqs = [110, 164.81, 220, 261.63]
  const nodes: OscillatorNode[] = []
  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = f
    osc.detune.value = (idx - 1.5) * 4
    osc.connect(filter)
    osc.start()
    nodes.push(osc)
  })

  audioRef.musicGain = musicGain
  audioRef.musicNodes = nodes
}

export function stopAmbientMusic(): void {
  if (audioRef.musicNodes.length === 0) return
  for (const osc of audioRef.musicNodes) {
    try {
      osc.stop()
      osc.disconnect()
    } catch {
      // Ignore already-stopped oscillators
    }
  }
  audioRef.musicGain?.disconnect()
  audioRef.musicGain = null
  audioRef.musicNodes = []
}

// ─────────────────────────────────────────────────────────────
// Haptic feedback
// ─────────────────────────────────────────────────────────────

export function vibrate(pattern: number | number[] = 12): void {
  if (!useSettingsStore.getState().settings.vibration) return
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern)
  }
}

// ─────────────────────────────────────────────────────────────
// Sound event implementations
// ─────────────────────────────────────────────────────────────

function playSoundEvent(event: SoundEvent) {
  switch (event) {
    case 'click':
      playTone(800, 0.08, 'square', 0.1, 0.005, 0.05)
      break

    case 'cell_select':
      playTone(600, 0.06, 'sine', 0.08, 0.005, 0.04)
      break

    case 'number_place':
      playTone(520, 0.12, 'sine', 0.2, 0.01, 0.08)
      break

    case 'number_correct':
      playTone(660, 0.15, 'sine', 0.25)
      setTimeout(() => playTone(880, 0.12, 'sine', 0.2), 80)
      break

    case 'number_error':
      playTone(180, 0.25, 'sawtooth', 0.2, 0.005, 0.15)
      setTimeout(() => playTone(150, 0.2, 'sawtooth', 0.15), 100)
      break

    case 'note_toggle':
      playTone(440, 0.08, 'triangle', 0.12)
      break

    case 'erase':
      playTone(300, 0.1, 'triangle', 0.15, 0.005, 0.08)
      break

    case 'hint':
      playChord([440, 554, 659], 0.3, 'sine', 0.15)
      break

    case 'undo':
      playTone(400, 0.1, 'triangle', 0.15)
      setTimeout(() => playTone(350, 0.08, 'triangle', 0.1), 60)
      break

    case 'puzzle_complete': {
      const notes = [523, 659, 784, 1047]
      notes.forEach((f, i) => setTimeout(() => playTone(f, 0.4, 'sine', 0.3), i * 120))
      setTimeout(() => playChord([523, 659, 784, 1047], 1.0, 'sine', 0.2), 600)
      break
    }

    case 'achievement_unlock':
      playChord([659, 784, 988], 0.2, 'sine', 0.2)
      setTimeout(() => playChord([784, 988, 1245], 0.3, 'sine', 0.25), 200)
      setTimeout(() => playTone(1568, 0.5, 'sine', 0.3), 450)
      break

    case 'level_up': {
      const levelNotes = [523, 587, 659, 698, 784, 880, 988, 1047]
      levelNotes.forEach((f, i) => setTimeout(() => playTone(f, 0.15, 'sine', 0.2), i * 60))
      break
    }

    case 'combo':
      playChord([880, 1100], 0.15, 'sine', 0.2)
      break

    case 'pause':
      playTone(440, 0.1, 'sine', 0.2)
      setTimeout(() => playTone(330, 0.15, 'sine', 0.15), 80)
      break
  }
}

// ─────────────────────────────────────────────────────────────
// Hook
// ─────────────────────────────────────────────────────────────

export function useAudio() {
  const soundEnabled = useSettingsStore(s => s.settings.soundEnabled)

  const play = useCallback((event: SoundEvent) => {
    if (!soundEnabled) return
    getAudioContext()
    playSoundEvent(event)
  }, [soundEnabled])

  return { play }
}
