import { type ComponentProps, type ReactNode, useId } from 'react';

import { FIELD_BOX, FIELD_INPUT } from './button-styles';

interface TextFieldProps extends ComponentProps<'input'> {
  label: string;
  hint?: string;
  trailing?: ReactNode;
}

export function TextField({ label, hint, trailing, ...input }: TextFieldProps) {
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold text-[13px]">
        {label}
      </label>
      <div className={`h-[50px] pr-1.5 pl-3.5 ${FIELD_BOX}`}>
        <input
          id={id}
          aria-describedby={hint ? hintId : undefined}
          className={`${FIELD_INPUT} disabled:opacity-50`}
          required
          {...input}
        />
        {trailing}
      </div>
      {hint && (
        <p id={hintId} className="text-muted text-xs">
          {hint}
        </p>
      )}
    </div>
  );
}
