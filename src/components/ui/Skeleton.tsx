import { Card } from './Card'

export const Skeleton = ({ className = '' }: { className?: string }) => <div className={`shimmer ${className}`} aria-hidden="true" />

export function CardSkeleton() {
  return (
    <Card className="flex h-[168px] flex-col justify-between" aria-hidden="true">
      <Skeleton className="h-4 w-2/3" />
      <Skeleton className="h-7 w-1/2" />
      <Skeleton className="h-9 w-full" />
    </Card>
  )
}

export function ChartSkeleton() {
  return (
    <Card className="flex h-[260px] flex-col justify-between" aria-hidden="true">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-0.5 w-full" />
      <Skeleton className="h-3 w-full" />
    </Card>
  )
}

export function TableSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-5" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} className="h-9 w-full" />
      ))}
    </div>
  )
}
