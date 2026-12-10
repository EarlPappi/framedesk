export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-[15px] font-semibold tracking-tight">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6">
        <rect width="24" height="24" rx="6" className="fill-accent" />
        <path d="M7 7h10v2.5H9.5V11H15v2.5H9.5V17H7Z" fill="white" />
      </svg>
      <span className={compact ? "sr-only sm:not-sr-only" : undefined}>FrameDesk</span>
    </span>
  );
}
