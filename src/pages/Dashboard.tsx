import { useState } from 'react'
import { AlertFeed } from '../components/dashboard/AlertFeed'
import { KPICard } from '../components/dashboard/KPICard'
import { ScenarioSwitcher } from '../components/dashboard/ScenarioSwitcher'
import { SensorChart } from '../components/dashboard/SensorChart'
import { SessionStrip } from '../components/dashboard/SessionStrip'
import { ProblemBanner } from '../components/ui/ProblemBanner'
import { CardSkeleton, ChartSkeleton } from '../components/ui/Skeleton'
import { trendOf } from '../core/trend'
import { SENSOR_IDS, type SensorId } from '../core/types'
import { usePrefs } from '../store/usePrefs'
import { useSimulation } from '../store/useSimulation'

/** Charted in this order, skipping any the car does not report. */
const CHARTS: SensorId[] = ['coolant', 'oil', 'battery', 'load', 'rpm', 'speed']
const RANGES = [1, 5, 15]
/** 30 seconds of readings. */
const SPARK_READINGS = 15

export function Dashboard() {
  const { latest, history, severities, events } = useSimulation()
  const units = usePrefs((s) => s.units)
  const [minutes, setMinutes] = useState(1)

  return (
    <div className="flex flex-col gap-5 mobile:gap-4">
      <h1 className="text-h1">Live Vehicle Health Dashboard</h1>
      <ScenarioSwitcher />
      <ProblemBanner
        links={[
          { to: '/radius', label: 'How far can I go?' },
          { to: '/faults', label: 'What’s wrong?' },
        ]}
      />

      <section aria-label="Sensor readings" aria-busy={!latest} className="grid grid-cols-4 gap-4 mobile:grid-cols-1 lcd:gap-3">
        {SENSOR_IDS.map((id) =>
          latest ? (
            <KPICard
              key={id}
              sensor={id}
              value={latest.values[id]}
              severity={severities[id]}
              trend={trendOf(id, history)}
              recent={history.slice(-SPARK_READINGS).map((r) => r.values[id])}
              units={units}
            />
          ) : (
            <CardSkeleton key={id} />
          ),
        )}
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)_340px] gap-5 compact:grid-cols-1">
        <section aria-labelledby="charts-title">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id="charts-title" className="text-h2">
              Real-Time Sensor Charts
            </h2>
            <div role="group" aria-label="Chart time range" className="flex gap-1 rounded-md border border-border bg-surface p-1">
              {RANGES.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={m === minutes}
                  onClick={() => setMinutes(m)}
                  className={`h-8 rounded-sm px-3 text-small font-semibold lcd:h-12 mobile:h-11 ${m === minutes ? 'bg-accent text-white' : 'text-text-faint hover:bg-border'}`}
                >
                  {m} min
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mobile:grid-cols-1">
            {CHARTS.filter((id) => !latest || Number.isFinite(latest.values[id]))
              .slice(0, 4)
              .map((id) =>
              latest ? (
                <SensorChart key={id} sensor={id} history={history} events={events} severity={severities[id]} rangeMs={minutes * 60_000} units={units} />
              ) : (
                <ChartSkeleton key={id} />
              ),
            )}
          </div>
        </section>
        <AlertFeed />
      </div>
      <SessionStrip />
    </div>
  )
}
