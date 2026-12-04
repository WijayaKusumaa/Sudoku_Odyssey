import { useEffect } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { useNavStore } from '@/stores/navStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { startAmbientMusic, stopAmbientMusic } from '@/hooks/useAudio'
import { HomeScreen } from '@/components/screens/HomeScreen'
import { ModeSelectScreen } from '@/components/screens/ModeSelectScreen'
import { DifficultyScreen } from '@/components/screens/DifficultyScreen'
import { GameScreen } from '@/components/screens/GameScreen'
import { PauseScreen } from '@/components/screens/PauseScreen'
import { CompletionScreen } from '@/components/screens/CompletionScreen'
import { ProfileScreen } from '@/components/screens/ProfileScreen'
import { StatsScreen } from '@/components/screens/StatsScreen'
import { AchievementsScreen } from '@/components/screens/AchievementsScreen'
import { SettingsScreen } from '@/components/screens/SettingsScreen'
import { DailyScreen } from '@/components/screens/DailyScreen'
import { AchievementToast } from '@/components/effects/AchievementToast'
import type { Screen, AnimationSpeed } from '@/types'

const pageVariants = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit:    { opacity: 0, x: -20 },
}

const SPEED_DURATION: Record<AnimationSpeed, number> = {
  slow:   0.35,
  normal: 0.2,
  fast:   0.1,
  off:    0,
}

function ScreenRenderer({ screen }: { screen: Screen }) {
  switch (screen) {
    case 'home':              return <HomeScreen />
    case 'mode-select':       return <ModeSelectScreen />
    case 'difficulty-select': return <DifficultyScreen />
    case 'game':              return <GameScreen />
    case 'pause':             return <PauseScreen />
    case 'completion':        return <CompletionScreen />
    case 'profile':           return <ProfileScreen />
    case 'stats':             return <StatsScreen />
    case 'achievements':      return <AchievementsScreen />
    case 'settings':          return <SettingsScreen />
    case 'daily':             return <DailyScreen />
    default:                  return <HomeScreen />
  }
}

function App() {
  const { screen } = useNavStore()
  const { theme, animationSpeed, musicEnabled } = useSettingsStore(s => s.settings)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.classList.toggle('dark', theme !== 'light')
  }, [theme])

  useEffect(() => {
    if (!musicEnabled) {
      stopAmbientMusic()
      return
    }

    const startOnGesture = () => {
      startAmbientMusic()
    }

    startAmbientMusic()
    window.addEventListener('pointerdown', startOnGesture, { once: true })
    window.addEventListener('keydown', startOnGesture, { once: true })

    return () => {
      window.removeEventListener('pointerdown', startOnGesture)
      window.removeEventListener('keydown', startOnGesture)
    }
  }, [musicEnabled])

  return (
    <MotionConfig reducedMotion={animationSpeed === 'off' ? 'always' : 'never'}>
      <div className="app-shell min-h-screen bg-[#020408] text-white overflow-x-hidden">
        {theme === 'cyber' && <div className="scanline" />}

        <AchievementToast />

        <AnimatePresence mode="wait">
          <motion.div
            key={screen}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: SPEED_DURATION[animationSpeed], ease: 'easeInOut' }}
            className="min-h-screen"
          >
            <ScreenRenderer screen={screen} />
          </motion.div>
        </AnimatePresence>
      </div>
    </MotionConfig>
  )
}

export default App
