import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Shell } from './components/layout/Shell'
import { Dashboard } from './pages/Dashboard'
import { Fault } from './pages/Fault'
import { History } from './pages/History'
import { Insights } from './pages/Insights'
import { Radius } from './pages/Radius'
import { Reports } from './pages/Reports'
import { Splash } from './pages/Splash'
import { SPLASH_KEY } from './core/signOut'
import { usePrefs } from './store/usePrefs'

export function App() {
  const [ready, setReady] = useState(() => sessionStorage.getItem(SPLASH_KEY) === '1')
  const finishSplash = useCallback(() => {
    sessionStorage.setItem(SPLASH_KEY, '1')
    setReady(true)
  }, [])

  const theme = usePrefs((s) => s.theme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}>
      <AnimatePresence>{!ready && <Splash key="splash" onDone={finishSplash} />}</AnimatePresence>
      {ready && (
        <motion.div className="h-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <Routes>
              <Route element={<Shell />}>
                <Route index element={<Dashboard />} />
                <Route path="insights" element={<Insights />} />
                <Route path="radius" element={<Radius />} />
                <Route path="faults" element={<Fault />} />
                <Route path="history" element={<History />} />
                <Route path="reports" element={<Reports />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </motion.div>
      )}
    </MotionConfig>
  )
}
