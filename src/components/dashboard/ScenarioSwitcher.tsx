import { motion } from 'framer-motion'
import { FlaskConical } from 'lucide-react'
import { useRef, type KeyboardEvent } from 'react'
import { SCENARIOS, getScenario } from '../../core/sensors'
import { useSimulation } from '../../store/useSimulation'
import { Card } from '../ui/Card'

export function ScenarioSwitcher() {
  const scenario = useSimulation((s) => s.scenario)
  const setScenario = useSimulation((s) => s.setScenario)
  const group = useRef<HTMLDivElement>(null)

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!step) return
    e.preventDefault()
    const index = (SCENARIOS.findIndex((s) => s.id === scenario) + step + SCENARIOS.length) % SCENARIOS.length
    const next = SCENARIOS[index]
    if (!next) return
    setScenario(next.id)
    group.current?.querySelectorAll('button')[index]?.focus()
  }

  return (
    <Card as="section" aria-label="Simulation control" className="flex items-center gap-5 !py-3 compact:flex-col compact:items-stretch compact:gap-2">
      <div className="shrink-0 compact:flex compact:items-baseline compact:justify-between compact:gap-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <FlaskConical size={16} strokeWidth={2.5} className="text-teal" aria-hidden="true" />
          Simulation Control
        </h2>
        <p className="text-small text-text-muted mobile:hidden">{getScenario(scenario).description}</p>
      </div>
      <div
        ref={group}
        role="radiogroup"
        aria-label="Fault scenario"
        onKeyDown={onKeyDown}
        className="ml-auto flex rounded-md border border-border bg-bg-alt p-1 compact:ml-0 compact:w-full"
      >
        {SCENARIOS.map((s) => {
          const active = s.id === scenario
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={s.label}
              tabIndex={active ? 0 : -1}
              onClick={() => setScenario(s.id)}
              className={`relative h-10 rounded-md px-4 text-small font-semibold lcd:h-12 lcd:text-body mobile:h-11 mobile:px-1 compact:flex-1 compact:basis-0 ${
                active ? 'text-white' : 'text-text-faint hover:bg-border hover:text-text'
              }`}
            >
              {active && (
                <motion.span layoutId="scenario-pill" className="absolute inset-0 rounded-md bg-accent" transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} />
              )}
              <span className="relative compact:hidden">{s.label}</span>
              <span className="relative hidden whitespace-nowrap compact:inline">{s.short}</span>
            </button>
          )
        })}
      </div>
    </Card>
  )
}
