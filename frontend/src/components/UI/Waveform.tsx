interface WaveformProps {
  active?: boolean
  bars?: number
}

const HEIGHTS = [40, 70, 100, 60, 85, 45, 95, 55, 75]

export function Waveform({ active = false, bars = 9 }: WaveformProps) {
  const count = Math.min(9, Math.max(7, bars))

  return (
    <div className="flex h-6 items-center gap-1" aria-hidden="true">
      {HEIGHTS.slice(0, count).map((peak, index) => (
        <span
          key={index}
          className="w-1 origin-center rounded-full bg-accent"
          style={{
            height: `${peak}%`,
            animation: active ? `waveform-bar 900ms ease-in-out ${index * 90}ms infinite` : undefined,
            opacity: active ? 1 : 0.4,
            transform: active ? undefined : 'scaleY(0.45)',
          }}
        />
      ))}
    </div>
  )
}
