interface StarProps {
  isOn?: boolean;
  className?: string;
}

export function Star({ isOn = true, className = 'size-3.5' }: StarProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`shrink-0 ${isOn ? 'fill-other stroke-other' : 'fill-none stroke-muted'} ${className}`}
      strokeWidth={1.5}
      strokeLinejoin="round"
    >
      <path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 3 1.1-6.1-4.5-4.3 6.1-.8z" />
    </svg>
  );
}
