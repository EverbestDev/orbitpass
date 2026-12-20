export function OrbitMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#0b0b0c" />
      <ellipse cx="16" cy="16" rx="11.5" ry="5.2" fill="none" stroke="#b6f04a" strokeWidth="2" transform="rotate(-28 16 16)" />
      <circle cx="16" cy="16" r="4.6" fill="#b6f04a" />
      <circle cx="25.2" cy="10.4" r="2" fill="#fff" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <OrbitMark />
      <span className="font-display text-xl">orbitpass</span>
    </span>
  );
}
