type IconProps = { className?: string }

const base = {
  width: 16,
  height: 16,
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
}

export function ArrowDown({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M8 2.5v11M3.5 9 8 13.5 12.5 9" />
    </svg>
  )
}

export function ArrowUp({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M8 13.5v-11M3.5 7 8 2.5 12.5 7" />
    </svg>
  )
}

export function ArrowRight({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M2.5 8h11M9 3.5 13.5 8 9 12.5" />
    </svg>
  )
}

export function ArrowUpRight({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6" />
    </svg>
  )
}

/** A playing-card heart, drawn so it renders the same on every platform. */
export function Heart({ className }: IconProps) {
  return (
    <svg viewBox="0 0 32 30" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        d="M16 28.5C6.2 20.6 2 14.9 2 9.6 2 5.2 5.3 2 9.3 2c2.7 0 5.3 1.5 6.7 3.9C17.4 3.5 20 2 22.7 2 26.7 2 30 5.2 30 9.6c0 5.3-4.2 11-14 18.9Z"
      />
    </svg>
  )
}
