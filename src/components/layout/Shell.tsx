import { X } from 'lucide-react'
import { motion } from 'framer-motion'
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useAlertSound } from '../../hooks/useAlertSound'
import { useSwipeNav } from '../../hooks/useSwipeNav'
import { useViewMode, type Frame } from '../../hooks/useViewMode'
import { useSimulation } from '../../store/useSimulation'
import { ErrorBanner } from '../ui/ErrorBanner'
import { ErrorBoundary } from '../ui/ErrorBoundary'
import { BottomNav } from './BottomNav'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

/** Shows another device's view at its real size, scaled down only if it does not fit. */
function DeviceFrame({ frame, onExit, children }: { frame: Frame; onExit: () => void; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col items-center overflow-hidden bg-navy text-white">
      <div className="flex h-14 shrink-0 items-center gap-4">
        <span className="font-semibold">Preview: {frame.label}</span>
        <button type="button" onClick={onExit} className="flex h-10 items-center gap-2 rounded-md px-3 font-semibold hover:bg-navy-soft">
          <X size={16} strokeWidth={2.5} aria-hidden="true" />
          Exit preview
        </button>
      </div>
      <div style={{ width: frame.width * frame.scale, height: frame.height * frame.scale }}>
        <div
          className="origin-top-left overflow-hidden rounded-lg text-text shadow-xl ring-4 ring-navy-soft"
          style={{ width: frame.width, height: frame.height, transform: `scale(${frame.scale})` }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

export function Shell() {
  const { status, start, stop, reset, notice, dismissNotice } = useSimulation()
  const { mode, frame, choose } = useViewMode()
  const swipe = useSwipeNav(mode === 'mobile')

  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  useAlertSound()

  useLayoutEffect(() => {
    main.current?.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    start()
    return stop
  }, [start, stop])

  const app = (
    <div data-view={mode} className="relative flex h-full overflow-hidden bg-bg-alt">
      {mode === 'desktop' && <Sidebar />}
      <div className="flex min-w-0 flex-1 flex-col lcd:text-[16px]">
        <Header />
        <main ref={main} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-6 lcd:p-4 mobile:touch-pan-y mobile:p-4" {...swipe}>
          {status === 'error' && <ErrorBanner message="Live sensor data stopped unexpectedly." onRetry={reset} />}
          {notice && <ErrorBanner message={`${notice} Showing the demo again.`} onRetry={dismissNotice} actionLabel="Dismiss" />}
          <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.32 }}>
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
          </motion.div>
        </main>
        {mode !== 'desktop' && <BottomNav />}
      </div>
    </div>
  )

  return frame ? (
    <DeviceFrame frame={frame} onExit={() => choose(null)}>
      {app}
    </DeviceFrame>
  ) : (
    app
  )
}
