export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`font-display font-semibold tracking-[-0.01em] ${className}`}>
      Owned<span className="text-accent">?</span>
    </span>
  );
}
