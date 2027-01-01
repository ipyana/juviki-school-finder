export function Crest({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M32 4 8 12v18c0 15 10 25 24 30 14-5 24-15 24-30V12z" className="fill-primary" />
      <circle cx="32" cy="24" r="8" className="fill-sun" />
      <path
        d="M14 40c6-4 12-4 18 0 6-4 12-4 18 0v6c-6-4-12-4-18 0-6-4-12-4-18 0z"
        className="fill-primary-foreground"
      />
    </svg>
  );
}
