import { ChevronDown, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { DTC_DATABASE, searchDtc } from '../../core/dtc'
import type { DtcCategory, DtcEntry } from '../../core/types'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { Card } from '../ui/Card'
import { EmptyState } from '../ui/EmptyState'
import { CATEGORIES, CategoryGrid } from './CategoryGrid'
import { FaultCard } from './FaultCard'

const LEVEL = { CRITICAL: 'crit', WARNING: 'warn', INFORMATIONAL: 'minor' } as const

function ResultRow({ entry, open, onToggle }: { entry: DtcEntry; open: boolean; onToggle: () => void }) {
  return (
    <li className="border-t border-border first:border-t-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex min-h-14 w-full items-center gap-4 px-5 py-2 text-left hover:bg-bg-alt focus-visible:outline-offset-[-2px] mobile:gap-3 mobile:px-4"
      >
        <span className="w-14 shrink-0 font-mono text-mono">{entry.code}</span>
        <span className="min-w-0 flex-1 font-medium">{entry.title}</span>
        <Badge severity={LEVEL[entry.severity]} />
        <ChevronDown size={20} className={`shrink-0 text-text-faint transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div className="bg-bg-alt p-4 mobile:p-2">
          <FaultCard dtc={entry} />
        </div>
      )}
    </li>
  )
}

export function DTCSearch() {
  // Links from Problems History open a code directly, e.g. /faults?code=P0217.
  const [params] = useSearchParams()
  const linkedCode = params.get('code')
  const section = useRef<HTMLElement>(null)
  const [query, setQuery] = useState(linkedCode ?? '')
  const [category, setCategory] = useState<DtcCategory | null>(null)
  const [openCode, setOpenCode] = useState<string | null>(null)

  const searching = query.trim() !== ''
  const results = useMemo(() => {
    if (searching) return searchDtc(query)
    return category ? DTC_DATABASE.filter((e) => e.category === category) : []
  }, [query, searching, category])

  // A single match is what the driver was looking for, so open it straight away.
  useEffect(() => setOpenCode(results.length === 1 ? (results[0]?.code ?? null) : null), [results])

  useEffect(() => {
    if (linkedCode) section.current?.scrollIntoView({ block: 'start' })
  }, [linkedCode])

  const heading = searching ? `${results.length} ${results.length === 1 ? 'match' : 'matches'}` : CATEGORIES.find((c) => c.id === category)?.label

  return (
    <section ref={section} aria-labelledby="lookup-title" className="flex flex-col gap-4">
      <div>
        <h2 id="lookup-title" className="text-h2">
          Look up any car problem
        </h2>
        <p className="text-text-muted">Type a code from your mechanic or describe the problem.</p>
      </div>
      <div className="relative">
        <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-faint" aria-hidden="true" />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setCategory(null)
          }}
          aria-label="Search by code or problem"
          placeholder="Try P0217, P0128 or battery"
          autoComplete="off"
          spellCheck={false}
          className="h-12 w-full rounded-md border border-border-strong bg-surface pl-12 pr-12 text-text placeholder:text-text-muted"
        />
        {query && (
          <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md hover:bg-border">
            <X size={20} aria-hidden="true" />
          </button>
        )}
      </div>
      <CategoryGrid
        active={category}
        onSelect={(c) => {
          setCategory(c)
          setQuery('')
        }}
      />
      {(searching || category) && (
        <Card as="section" padded={false} className="overflow-hidden" aria-live="polite">
          {results.length > 0 ? (
            <>
              <h3 className="border-b border-border px-5 py-3 font-semibold mobile:px-4">{heading}</h3>
              <ul>
                {results.map((e) => (
                  <ResultRow key={e.code} entry={e} open={openCode === e.code} onToggle={() => setOpenCode(openCode === e.code ? null : e.code)} />
                ))}
              </ul>
            </>
          ) : (
            <EmptyState
              compact
              art="search"
              title="No match found"
              text="Check the code, or try a simpler word such as oil, brakes or battery."
              action={
                <Button variant="secondary" onClick={() => setQuery('')}>
                  Clear search
                </Button>
              }
            />
          )}
        </Card>
      )}
    </section>
  )
}
