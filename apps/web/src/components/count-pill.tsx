export function CountPill({ count }: { count: number }) {
  return (
    <span className="rounded-full bg-other/12 px-2.5 py-0.5 font-semibold text-other text-xs tabular-nums">
      {count}
    </span>
  );
}
