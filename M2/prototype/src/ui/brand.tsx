// The ClinicBook identity. The mark is a medical cross with a heartbeat that ends in a tick:
// care, and a booking confirmed. The cross is deliberately teal: a red cross on white is a protected emblem.

export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="cb-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#12857f" />
          <stop offset="1" stopColor="#07484f" />
        </linearGradient>
      </defs>
      <path fill="url(#cb-mark)"
        d="M19 3h10a4 4 0 0 1 4 4v8h8a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4h-8v8a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4v-8H7a4 4 0 0 1-4-4V19a4 4 0 0 1 4-4h8V7a4 4 0 0 1 4-4Z" />
      <path fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"
        d="M7 25h8l3.2-7 5 15 4.3-11 2.8 4.5L41 16" />
    </svg>
  )
}

export function Logo({ tagline }: { tagline: string }) {
  return (
    <span className="logo">
      <LogoMark />
      <span className="logo-text">
        <span className="wordmark">Clinic<em>Book</em></span>
        <small>{tagline}</small>
      </span>
    </span>
  )
}
