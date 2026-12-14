interface LogoMarkProps {
  size?: number
}

/** Inline robot-head mark: rounded square, two eyes, short antenna. */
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
      <rect
        x="2.5"
        y="5"
        width="27"
        height="24"
        rx="8.5"
        fill="#3b82f6"
        fillOpacity="0.16"
        stroke="#3b82f6"
        strokeWidth="1.5"
      />
      <path d="M16 5V2.8" stroke="#60a5fa" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="16" cy="2.4" r="1.4" fill="#60a5fa" />
      <circle cx="11.6" cy="16.6" r="2.2" fill="#e9f0fb" />
      <circle cx="20.4" cy="16.6" r="2.2" fill="#e9f0fb" />
      <path d="M12.4 22.4h7.2" stroke="#93c5fd" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}
