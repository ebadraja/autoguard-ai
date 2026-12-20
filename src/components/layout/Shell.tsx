import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { useSimulation } from '../../store/useSimulation'
import { ErrorBanner } from '../ui/ErrorBanner'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

export function Shell() {
  const { status, start, stop, reset } = useSimulation()
  useEffect(() => {
    start()
    return stop
  }, [start, stop])

  return (
    <div data-view="desktop" className="relative flex h-full overflow-hidden bg-bg-alt">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="min-h-0 flex-1 overflow-y-auto p-6">
          {status === 'error' && <ErrorBanner message="Live sensor data stopped unexpectedly." onRetry={reset} />}
          <Outlet />
        </main>
      </div>
    </div>
  )
}
