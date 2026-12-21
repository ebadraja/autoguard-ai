import { TriangleAlert } from 'lucide-react'
import { Button } from './Button'

export function ErrorBanner({ message, onRetry, actionLabel = 'Retry' }: { message: string; onRetry: () => void; actionLabel?: string }) {
  return (
    <div role="alert" className="mb-5 flex items-center gap-3 rounded-md border border-crit-border bg-crit-bg px-4 py-2 text-crit-fg">
      <TriangleAlert size={20} className="shrink-0" aria-hidden="true" />
      <p className="flex-1 font-medium">{message}</p>
      <Button variant="ghost" size="sm" onClick={onRetry}>
        {actionLabel}
      </Button>
    </div>
  )
}
