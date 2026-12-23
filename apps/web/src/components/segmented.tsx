interface SegmentedProps<Value extends string> {
  label: string;
  options: readonly { value: Value; label: string; name?: string; lang?: string }[];
  value: Value;
  isStretched?: boolean;
  isCompact?: boolean;
  isStretchedOnDesktop?: boolean;
  isOverCamera?: boolean;
  onChange: (value: Value) => void;
}

export function Segmented<Value extends string>({
  label,
  options,
  value,
  isStretched = false,
  isCompact = false,
  isStretchedOnDesktop = false,
  isOverCamera = false,
  onChange,
}: SegmentedProps<Value>) {
  return (
    <fieldset
      aria-label={label}
      className={`gap-0 rounded-full p-1 ${
        isStretched
          ? 'grid auto-cols-fr grid-flow-col'
          : isStretchedOnDesktop
            ? 'inline-flex w-max lg:grid lg:w-full lg:auto-cols-fr lg:grid-flow-col'
            : 'inline-flex'
      } ${isOverCamera ? 'bg-black/55' : 'bg-raised'}`}
    >
      {options.map(option => {
        const isCurrent = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            lang={option.lang}
            aria-label={option.name}
            aria-pressed={isCurrent}
            className={`h-9 cursor-pointer rounded-full text-sm ${isCompact ? 'px-2' : 'px-4'} ${
              isCurrent ? 'bg-ink font-semibold text-surface-deep' : 'font-medium text-ink'
            }`}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </fieldset>
  );
}
