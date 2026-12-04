import React, { useEffect, useRef, useCallback } from 'react'
import type { Particle } from '@/types'

interface ConfettiCannonProps {
  active: boolean
  duration?: number
}

const COLORS = ['#00d4ff', '#9d00ff', '#00ff87', '#ffd700', '#ff6b35', '#ff0099']

export function ConfettiCannon({ active, duration = 4000 }: ConfettiCannonProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const particlesRef = useRef<Particle[]>([])
  const animRef = useRef<number>(0)
  const startRef = useRef<number>(0)

  const spawnParticles = useCallback(() => {
    const count = 80
    const particles: Particle[] = []
    for (let i = 0; i < count; i++) {
      const angle = (Math.random() * 360 * Math.PI) / 180
      const speed = Math.random() * 8 + 3
      particles.push({
        id: i,
        x: window.innerWidth / 2,
        y: window.innerHeight * 0.4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 6,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        size: Math.random() * 8 + 4,
        life: 1,
        maxLife: 1,
      })
    }
    return particles
  }, [])

  useEffect(() => {
    if (!active) {
      cancelAnimationFrame(animRef.current)
      particlesRef.current = []
      return
    }

    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    particlesRef.current = spawnParticles()
    startRef.current = performance.now()

    // Second burst after 500ms
    const timer = setTimeout(() => {
      particlesRef.current = [...particlesRef.current, ...spawnParticles()]
    }, 500)

    function draw(now: number) {
      if (!ctx || !canvas) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      particlesRef.current = particlesRef.current.filter(p => p.life > 0)

      for (const p of particlesRef.current) {
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.2   // gravity
        p.vx *= 0.99  // air drag
        p.life -= 0.012

        ctx.save()
        ctx.globalAlpha = p.life
        ctx.fillStyle = p.color
        ctx.shadowColor = p.color
        ctx.shadowBlur = 6

        // Alternate between squares and circles
        if (p.id % 2 === 0) {
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size * 0.6)
        } else {
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.restore()
      }

      if (now - startRef.current < duration && particlesRef.current.length > 0) {
        animRef.current = requestAnimationFrame(draw)
      }
    }

    animRef.current = requestAnimationFrame(draw)

    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(animRef.current)
    }
  }, [active, duration, spawnParticles])

  if (!active) return null

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-50"
      style={{ width: '100vw', height: '100vh' }}
    />
  )
}
