import mark from '../assets/mark-light.svg';

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-[0.3em] font-display tracking-tight ${className}`}
    >
      <img src={mark} alt="" className="size-[1.2em]" />
      <span>
        Owned<span className="text-accent">?</span>
      </span>
    </span>
  );
}
