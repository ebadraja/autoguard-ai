import { format } from 'date-fns'
import {
  BatteryCharging,
  Camera,
  Car,
  ClipboardCheck,
  Clock3,
  Fuel,
  Gauge,
  ListChecks,
  OctagonAlert,
  Route,
  Thermometer,
  Wind,
  CircleCheck,
  Hourglass,
} from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ConnectCarButton } from '../components/car/ConnectCar'
import { Facts, has, Meter, NOT_REPORTED, ScoreRing, Section, Tile, TrimBar, VerdictBox } from '../components/insights/parts'
import { Badge } from '../components/ui/Badge'
import { Card } from '../components/ui/Card'
import { CardSkeleton } from '../components/ui/Skeleton'
import { Sparkline } from '../components/ui/Sparkline'
import { findDtc, genericDtc } from '../core/dtc'
import { EXTRA_IDS } from '../core/extras'
import { formatReading } from '../core/format'
import {
  breathingVerdict,
  chargingVerdict,
  drivingStyle,
  economy,
  formatEconomy,
  formatExtra,
  mixtureVerdict,
  rangeKm,
  TANK_LITRES,
} from '../core/insights'
import { formatDistance } from '../core/format'
import { SENSORS } from '../core/sensors'
import { describeEvent } from '../core/session'
import type { Severity } from '../core/types'
import { usePrefs } from '../store/usePrefs'
import { useSimulation } from '../store/useSimulation'
import { vehicleCodes, vehicleStatus } from '../store/vehicle'

/** Used for the range estimate until the session has enough driving to measure. */
const TYPICAL_L_PER_100 = 8
const O2_READINGS = 30

const level = (value: number | undefined, warn: number, crit: number): Severity => (!has(value) ? 'good' : value >= crit ? 'crit' : value >= warn ? 'warn' : 'good')
const percent = (share: number) => `${Math.round(share * 100)} %`

export function Insights() {
  const { latest, history, faults, car, mode, snapshots, severities, session } = useSimulation()
  const units = usePrefs((s) => s.units)
  const readings = session.readings
  const count = readings.length
  // Session readings grow in place, so their count is what changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const eco = useMemo(() => economy(readings), [readings, count])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const style = useMemo(() => drivingStyle(readings), [readings, count])

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-h1">Car Insights</h1>
        <p className="text-text-muted">
          {mode === 'car' ? 'Everything your car’s computer reports, explained.' : 'What a connected car reports beyond the basics. Demo car shown.'}
        </p>
      </div>
      <ConnectCarButton />
    </div>
  )

  if (!latest)
    return (
      <div className="flex flex-col gap-5">
        {header}
        <div className="grid grid-cols-4 gap-4 lcd:grid-cols-2 mobile:grid-cols-1">
          {Array.from({ length: 4 }, (_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    )

  const x = latest.extra ?? {}
  const v = latest.values
  const status = vehicleStatus(car, faults)
  const codes = vehicleCodes(car, faults)
  const perHundred = eco.average ?? eco.now ?? TYPICAL_L_PER_100
  const mixture = has(x.stft) && has(x.ltft) ? mixtureVerdict(x.stft, x.ltft) : null
  const breathing = has(x.throttle) && has(v.load) ? breathingVerdict(x.throttle, v.load, x.timing) : null
  const charging = has(v.battery) ? chargingVerdict(v.battery, v.rpm) : null
  const o2 = history.slice(-O2_READINGS).flatMap((r) => (has(r.extra?.o2) ? [r.extra.o2] : []))
  const reported = mode === 'car' && car ? car.info.extras.length : EXTRA_IDS.length

  return (
    <div className="flex flex-col gap-5 mobile:gap-4">
      {header}

      <div className="grid grid-cols-4 gap-4 lcd:grid-cols-2 mobile:grid-cols-1 lcd:gap-3">
        <Tile
          icon={OctagonAlert}
          label="Check-engine light"
          value={status ? (status.mil ? 'On' : 'Off') : '-'}
          detail={status ? `${status.codeCount} ${status.codeCount === 1 ? 'code' : 'codes'} stored` : NOT_REPORTED}
          badge={status?.mil ? { severity: 'crit', label: 'Get checked' } : undefined}
        />
        <Tile
          icon={Fuel}
          label="Fuel left"
          value={has(x.fuelLevel) ? `${Math.round(x.fuelLevel)} %` : '-'}
          detail={has(x.fuelLevel) ? `About ${formatDistance(rangeKm(x.fuelLevel, perHundred), units)} to empty` : NOT_REPORTED}
          badge={has(x.fuelLevel) && x.fuelLevel < 15 ? { severity: x.fuelLevel < 7 ? 'crit' : 'warn', label: x.fuelLevel < 7 ? 'Very low' : 'Low' } : undefined}
        />
        <Tile
          icon={Gauge}
          label="Fuel use now"
          value={eco.now !== null ? formatEconomy(eco.now, units) : eco.perHour !== null ? `${eco.perHour.toFixed(1)} L/h` : '-'}
          detail={eco.average !== null ? `Average this session: ${formatEconomy(eco.average, units)}` : eco.perHour !== null ? 'Idling: measured per hour' : 'Needs air flow and speed readings'}
        />
        <Tile
          icon={Route}
          label="Driving score"
          value={style ? `${style.score} / 100` : '-'}
          detail={style ? (style.score >= 80 ? 'Smooth driving' : style.score >= 60 ? 'Some hard driving' : 'Hard on the car') : 'Builds up as you drive'}
        />
      </div>

      <div className="grid grid-cols-2 gap-5 mobile:grid-cols-1 lcd:gap-4">
        <Section title="Fuel and air mixture" icon={Wind} help="How much the engine corrects its fuel to keep the right mix of air and petrol. Small numbers are normal.">
          <TrimBar label="Short-term fuel trim" value={x.stft} />
          <TrimBar label="Long-term fuel trim" value={x.ltft} />
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-medium">Oxygen sensor</span>
              <span className={`tabular-nums ${has(x.o2) ? 'font-semibold' : 'text-text-muted'}`}>{has(x.o2) ? formatExtra('o2', x.o2, units) : NOT_REPORTED}</span>
            </div>
            {o2.length > 2 && (
              <>
                <Sparkline values={o2} severity={mixture?.severity ?? 'good'} minSpan={0.8} className="mt-1 h-10 w-full" />
                <p className="text-small text-text-muted">A healthy sensor swings quickly between about 0.1 and 0.9 V.</p>
              </>
            )}
          </div>
          {mixture && <VerdictBox verdict={mixture} />}
        </Section>

        <Section title="Engine breathing and power" icon={Gauge} help="How far the pedal is pressed, how much air the engine pulls in, and when the spark fires.">
          <Meter label="Throttle opening" value={x.throttle} text={has(x.throttle) ? formatExtra('throttle', x.throttle, units) : ''} min={0} max={100} severity={level(x.throttle, 70, 90)} />
          <Meter
            label="Intake manifold pressure"
            value={x.map}
            text={has(x.map) ? formatExtra('map', x.map, units) : ''}
            min={0}
            max={x.baro ?? 101}
            note="Low when cruising, close to the outside air pressure at full throttle."
          />
          <Meter label="Engine load" value={v.load} text={formatReading('load', v.load, units)} min={0} max={100} severity={severities.load === 'crit' ? 'crit' : severities.load === 'warn' ? 'warn' : 'good'} />
          <Meter label="Spark timing" value={x.timing} text={has(x.timing) ? formatExtra('timing', x.timing, units) : ''} min={-10}
            max={40}
            severity={has(x.timing) && x.timing < 5 ? 'warn' : 'good'}
            note="Degrees before the piston reaches the top. The computer lowers it to protect a hot or knocking engine."
          />
          {breathing && <VerdictBox verdict={breathing} />}
        </Section>

        <Section title="Temperatures" icon={Thermometer}>
          <Meter label="Engine coolant" value={v.coolant} text={formatReading('coolant', v.coolant, units)} min={40} max={125} severity={severities.coolant === 'crit' ? 'crit' : severities.coolant === 'warn' ? 'warn' : 'good'} />
          <Meter
            label="Engine oil"
            value={x.oilTemp}
            text={has(x.oilTemp) ? formatExtra('oilTemp', x.oilTemp, units) : ''}
            min={40}
            max={150}
            severity={level(x.oilTemp, 120, 135)}
            note="Oil works best between about 90 and 120 °C. It thins out and protects less when hotter."
          />
          <Meter label="Air going into the engine" value={v.intake} text={formatReading('intake', v.intake, units)} min={0} max={70} severity={severities.intake === 'warn' ? 'warn' : 'good'} />
          <Meter label="Outside air" value={x.ambient} text={has(x.ambient) ? formatExtra('ambient', x.ambient, units) : ''} min={0} max={50} />
          <Meter
            label="Catalytic converter"
            value={x.catTemp}
            text={has(x.catTemp) ? formatExtra('catTemp', x.catTemp, units) : ''}
            min={0}
            max={1000}
            severity={level(x.catTemp, 800, 900)}
            note="Normally 400 to 800 °C. Much hotter usually means unburned fuel, often from a misfire."
          />
        </Section>

        <Section title="Battery and charging" icon={BatteryCharging}>
          <Meter label="Battery voltage" value={v.battery} text={formatReading('battery', v.battery, units)} min={10} max={15.5} severity={severities.battery === 'crit' ? 'crit' : severities.battery === 'warn' ? 'warn' : 'good'} />
          <Meter label="Engine speed" value={v.rpm} text={formatReading('rpm', v.rpm, units)} min={0} max={7000} severity={level(v.rpm, 4500, 6500)} />
          {charging && <VerdictBox verdict={charging} />}
          <p className="text-small text-text-muted">With the engine running, 13.5 to 14.7 V means the alternator is charging. With it off, a healthy battery sits around 12.6 V.</p>
        </Section>

        <Section title="Driving style" icon={Route} help="Worked out from speed, engine speed and load over this session.">
          {style ? (
            <>
              <div className="flex items-center gap-5 mobile:flex-col mobile:items-start">
                <ScoreRing score={style.score} />
                <div className="w-full">
                  <Facts
                    rows={[
                      ['Hard starts', String(style.harshAccel)],
                      ['Hard stops', String(style.harshBrake)],
                      ['Time above 4,500 RPM', percent(style.highRev)],
                      ['Time near full load', percent(style.highLoad)],
                      ['Time idling', percent(style.idle)],
                    ]}
                  />
                </div>
              </div>
              <ul className="flex flex-col gap-1.5">
                {style.tips.map((tip) => (
                  <li key={tip} className="flex gap-2">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-pill bg-teal" aria-hidden="true" />
                    {tip}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="text-text-muted">A score appears after a few readings.</p>
          )}
        </Section>

        <Section
          title="The car’s self-checks"
          icon={ListChecks}
          help="Your car tests these systems by itself while driving. They show as not finished after a battery change or after codes are cleared."
        >
          {status && status.monitors.length > 0 ? (
            <ul className="divide-y divide-border">
              {status.monitors.map((m) => (
                <li key={m.name} className="flex items-center gap-3 py-2">
                  {m.complete ? (
                    <CircleCheck size={20} className="shrink-0 text-good-fg" aria-hidden="true" />
                  ) : (
                    <Hourglass size={20} className="shrink-0 text-warn-fg" aria-hidden="true" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{m.name}</span>
                    <span className="block text-small text-text-muted">{m.checks}</span>
                  </span>
                  <span className={`shrink-0 text-small font-semibold ${m.complete ? 'text-good-fg' : 'text-warn-text'}`}>{m.complete ? 'Done' : 'Not finished'}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-text-muted">{NOT_REPORTED}</p>
          )}
          <p className="text-small text-text-muted">An emissions inspection needs these finished. A few days of normal driving usually completes them.</p>
        </Section>

        <Section title="Codes in the car’s memory" icon={ClipboardCheck}>
          {codes.stored.length + codes.pending.length === 0 ? (
            <p className="text-text-muted">No fault codes stored. {mode === 'demo' && 'Pick a scenario on the Dashboard to see one appear.'}</p>
          ) : (
            <ul className="divide-y divide-border">
              {[...codes.stored.map((code) => ({ code, pending: false })), ...codes.pending.map((code) => ({ code, pending: true }))].map(({ code, pending }) => {
                const dtc = findDtc(code) ?? genericDtc(code)
                return (
                  <li key={code + pending}>
                    <Link to={`/faults?code=${code}`} className="flex min-h-12 items-center gap-3 py-2 hover:bg-bg-alt focus-visible:outline-offset-[-2px]">
                      <span className="w-16 shrink-0 font-mono text-mono font-semibold">{code}</span>
                      <span className="min-w-0 flex-1">{dtc?.title ?? 'Unknown code'}</span>
                      <span className={`shrink-0 text-small font-semibold ${pending ? 'text-warn-text' : 'text-crit-fg'}`}>{pending ? 'Pending' : 'Stored'}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
          <p className="text-small text-text-muted">Stored codes turn on the check-engine light. Pending codes have been noticed once and are waiting to be confirmed.</p>
        </Section>

        <Section title="Trip and service counters" icon={Clock3}>
          <Facts
            rows={[
              ['Engine running this trip', has(x.runTime) ? formatExtra('runTime', x.runTime, units) : NOT_REPORTED],
              ['Distance since codes were cleared', has(x.distSinceClear) ? formatExtra('distSinceClear', x.distSinceClear, units) : NOT_REPORTED],
              ['Warm-ups since codes were cleared', has(x.warmups) ? formatExtra('warmups', x.warmups, units) : NOT_REPORTED],
              ['Distance with the warning light on', has(x.distWithMil) ? formatExtra('distWithMil', x.distWithMil, units) : NOT_REPORTED],
              ['Fuel used this session', `${eco.litres.toFixed(2)} L`],
            ]}
          />
          <p className="text-small text-text-muted">If a used car shows very few kilometres since codes were cleared, someone may have hidden a fault before selling it.</p>
        </Section>
      </div>

      <Section title="Snapshots when problems started" icon={Camera} help="When a problem first appears, every reading at that moment is saved. Mechanics call this a freeze frame.">
        {snapshots.length === 0 ? (
          <p className="text-text-muted">None yet. A snapshot is saved automatically the moment a reading goes outside its safe range.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 mobile:grid-cols-1">
            {snapshots.slice(0, 4).map(({ event, reading }) => (
              <Card key={event.id} className="!bg-bg-alt !shadow-none">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">{describeEvent(event)}</p>
                  <Badge severity={event.severity} size="sm" />
                </div>
                <p className="mb-2 text-small text-text-muted">
                  {format(event.at, 'h:mm:ss a')}
                  {event.dtc && `, code ${event.dtc}`}
                </p>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-small">
                  {(Object.keys(SENSORS) as (keyof typeof SENSORS)[]).map((id) => (
                    <div key={id} className="flex justify-between gap-2">
                      <dt className="truncate text-text-muted">{SENSORS[id].label}</dt>
                      <dd className={`tabular-nums ${id === event.sensor ? 'font-bold' : 'font-medium'}`}>{formatReading(id, reading.values[id], units)}</dd>
                    </div>
                  ))}
                  {(['throttle', 'stft', 'oilTemp', 'timing'] as const).map((id) =>
                    has(reading.extra?.[id]) ? (
                      <div key={id} className="flex justify-between gap-2">
                        <dt className="truncate text-text-muted">{id === 'stft' ? 'Fuel trim' : id === 'oilTemp' ? 'Oil temp' : id === 'timing' ? 'Spark timing' : 'Throttle'}</dt>
                        <dd className="font-medium tabular-nums">{formatExtra(id, reading.extra[id], units)}</dd>
                      </div>
                    ) : null,
                  )}
                </dl>
              </Card>
            ))}
          </div>
        )}
      </Section>

      <Section title="About this car" icon={Car}>
        <Facts
          rows={[
            ['Data from', mode === 'car' && car ? car.info.adapter : 'Demo car (simulated)'],
            ['Car language (protocol)', mode === 'car' && car ? car.info.protocol : 'Simulated'],
            ['Vehicle number (VIN)', mode === 'car' && car ? (car.info.vin ?? NOT_REPORTED) : 'Not available for the demo car'],
            ['Extra readings reported', `${reported} of ${EXTRA_IDS.length}`],
            ['Tank size used for range', `${TANK_LITRES} L (cars do not report this)`],
          ]}
        />
        {mode === 'demo' && <p className="text-small text-text-muted">Connect a car with an ELM327 adapter to see its real readings here.</p>}
      </Section>
    </div>
  )
}
