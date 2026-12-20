interface SegmentedProps<T extends string> {
  label: string
  options: readonly { id: T; label: string }[]
  value: T
  onChange: (value: T) => void
}

/** A small either/or choice, labelled on the left. */
export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex items-center justify-between gap-3 px-3 py-1.5">
      <span className="font-medium">{label}</span>
      <div className="flex rounded-md border border-border bg-bg-alt p-1">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            aria-pressed={o.id === value}
            onClick={() => onChange(o.id)}
            className={`h-8 rounded-sm px-3 text-small font-semibold lcd:h-12 mobile:h-11 mobile:px-2.5 ${o.id === value ? 'bg-accent text-white' : 'text-text-faint hover:bg-border'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
