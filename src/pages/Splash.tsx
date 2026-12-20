import { motion } from 'framer-motion'
import { useEffect } from 'react'
import { Logo } from '../components/layout/Logo'

export const SPLASH_MS = 1600

export function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onDone, SPLASH_MS)
    return () => clearTimeout(timer)
  }, [onDone])

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 text-white"
      style={{ background: 'linear-gradient(160deg, #0D1B2A, #1B2838)' }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.24 }}
      role="status"
      aria-label="Starting AutoGuard AI"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
      >
        <Logo size="lg" variant="mark" onDark animated />
      </motion.div>
      <motion.div
        className="flex flex-col items-center gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.3 }}
      >
        <span className="text-display">AutoGuard AI</span>
        <span className="text-body text-[#CBD5E1]">Vehicle Health Intelligence</span>
      </motion.div>
      <div className="absolute inset-x-0 bottom-0 h-1 bg-navy">
        <motion.div
          className="h-full origin-left bg-accent-hi"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: SPLASH_MS / 1000, ease: 'linear' }}
        />
      </div>
    </motion.div>
  )
}
