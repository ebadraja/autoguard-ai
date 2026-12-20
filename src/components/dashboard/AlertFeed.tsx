import { format } from 'date-fns'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { formatReading } from '../../core/format'
import { describeEvent } from '../../core/session'
import { usePrefs } from '../../store/usePrefs'
import { useSimulation } from '../../store/useSimulation'
import { Card } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { SEVERITY_STYLE } from '../ui/severity'

const SHOWN = 20

export function AlertFeed() {
  const events = useSimulation((s) => s.events)
  const units = usePrefs((s) => s.units)
  const list = useRef<HTMLUListElement>(null)
  const newest = events[0]?.id

  useEffect(() => {
    list.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [newest])

  return (
    <Card as="section" padded={false} aria-label="Live alert feed" className="flex h-full min-h-[320px] flex-col overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h2 className="text-h3">Live Alert Feed</h2>
        <span className="text-small text-text-muted">{events.length} total</span>
      </div>
      {events.length === 0 ? (
        <div className="flex flex-1 items-center justify-center">
          <EmptyState compact art="quiet" title="Nothing to report yet" text="Problems will appear here as we detect them." />
        </div>
      ) : (
        <div className="relative min-h-0 flex-1 compact:max-h-[360px] compact:overflow-y-auto">
          <ul ref={list} tabIndex={0} aria-live="polite" aria-label="Alerts, newest first" className="absolute inset-0 overflow-y-auto overflow-x-hidden focus-visible:outline-offset-[-2px] compact:static">
            <AnimatePresence initial={false}>
              {events.slice(0, SHOWN).map((e) => (
                <motion.li
                  key={e.id}
                  layout="position"
                  initial={{ opacity: 0, x: 48 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.42, ease: [0.34, 1.56, 0.64, 1] }}
                  className="flex gap-3 border-b border-border px-5 py-3"
                >
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-pill ${SEVERITY_STYLE[e.severity].solid} ${e.severity === 'crit' && e.status === 'active' ? 'crit-dot' : ''}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{describeEvent(e)}</p>
                    <p className="flex justify-between gap-2 text-small text-text-muted">
                      <span>{formatReading(e.sensor, e.value, units)}</span>
                      <time>{format(e.at, 'h:mm:ss a')}</time>
                    </p>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      )}
    </Card>
  )
}
