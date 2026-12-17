import { type ComponentProps, useId } from 'react';

interface TextFieldProps extends ComponentProps<'input'> {
  label: string;
  hint?: string;
}

export function TextField({ label, hint, ...input }: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold text-sm">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={hint ? hintId : undefined}
        className="rounded-xl border border-ink/25 bg-surface-deep/70 px-4 py-2.5 text-ink outline-accent focus:border-accent focus:outline-2"
        required
        {...input}
      />
      {hint && (
        <p id={hintId} className="text-ink/60 text-xs">
          {hint}
        </p>
      )}
    </div>
  );
}
