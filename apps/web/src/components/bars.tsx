interface BarsProps {
  bars: readonly { label: string; name: string; count: number }[];
  hasCounts?: boolean;
}

export function Bars({ bars, hasCounts = false }: BarsProps) {
  const highest = Math.max(1, ...bars.map(({ count }) => count));

  return (
    <ul className="flex flex-1 flex-col gap-[5px]">
      {bars.map(({ label, name, count }) => (
        <li key={label} className="flex items-center gap-2 text-muted text-xs tabular-nums">
          <span className="sr-only">{`${name}: ${count}`}</span>
          <span aria-hidden="true">{label}</span>
          <span
            aria-hidden="true"
            className="h-[7px] flex-1 overflow-hidden rounded-full bg-raised"
          >
            <span
              className="block h-full rounded-full bg-other"
              style={{ width: `${(count / highest) * 100}%` }}
            />
          </span>
          {hasCounts && (
            <span aria-hidden="true" className="min-w-5 text-right text-ink">
              {count}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
