const BUTTON =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-5 font-semibold disabled:cursor-default disabled:opacity-60';

export const MAIN_BUTTON = `${BUTTON} h-13 bg-accent text-base text-surface-deep shadow-[0_10px_24px_rgba(255,90,54,0.25)] hover:brightness-110`;
export const OTHER_BUTTON = `${BUTTON} h-13 border border-line text-base text-ink hover:bg-ink/5`;
export const SMALL_MAIN_BUTTON = `${BUTTON} h-11 bg-accent text-sm text-surface-deep hover:brightness-110`;
export const SMALL_OTHER_BUTTON = `${BUTTON} h-11 border border-line text-sm text-ink hover:bg-ink/5`;
export const ROUND_BUTTON =
  'inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink hover:bg-ink/10';
export const FIELD_BOX =
  'flex items-center gap-2 rounded-[14px] border border-line bg-surface focus-within:border-accent';
export const FIELD_INPUT =
  'min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted';
