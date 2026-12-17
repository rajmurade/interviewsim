interface LogoMarkProps {
  size?: number
}

/** Flat near-black concentric mark: outer ring and solid centre. */
export function LogoMark({ size = 28 }: LogoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="16" cy="16" r="12.75" stroke="#09090B" strokeWidth="2.5" />
      <circle cx="16" cy="16" r="6.25" fill="#09090B" />
    </svg>
  )
}
