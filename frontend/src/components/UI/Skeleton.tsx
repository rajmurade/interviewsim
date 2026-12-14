const bar = 'rounded-md bg-panel-strong motion-safe:animate-pulse'

export function Skeleton({ className = '' }: { className?: string }) {
  return <div aria-hidden="true" className={`${bar} ${className}`} />
}

/** Three muted blocks in place of a bare "Loading…" line. */
export function SkeletonStatus({ label, className = '' }: { label: string; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      <div className="space-y-3">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    </div>
  )
}
