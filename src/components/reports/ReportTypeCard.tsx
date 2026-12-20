import { CircleCheck, type LucideIcon } from 'lucide-react'
import { LIFT } from '../ui/Card'

interface ReportTypeCardProps {
  icon: LucideIcon
  title: string
  text: string
  selected: boolean
  onSelect: () => void
}

export function ReportTypeCard({ icon: Icon, title, text, selected, onSelect }: ReportTypeCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`relative flex items-start gap-4 rounded-md border bg-surface p-5 text-left shadow-sm mobile:p-4 ${LIFT} ${selected ? 'border-accent ring-1 ring-accent' : 'border-border'}`}
    >
      <Icon size={24} className={`shrink-0 ${selected ? 'text-accent-text' : 'text-teal'}`} aria-hidden="true" />
      <span className="flex-1">
        <span className="block text-h3">{title}</span>
        <span className="block text-text-muted">{text}</span>
      </span>
      {selected && <CircleCheck size={20} className="shrink-0 text-accent-text" aria-hidden="true" />}
    </button>
  )
}
