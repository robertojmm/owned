import type { Translations } from '../i18n/locales/es';

export type CameraProblem = keyof Translations['scanner']['problems'];

const PROBLEMS_BY_ERROR: Record<string, CameraProblem> = {
  NotAllowedError: 'denied',
  NotFoundError: 'noCamera',
  OverconstrainedError: 'noCamera',
  NotReadableError: 'busy',
};

export function getCameraProblem(error: unknown): CameraProblem {
  return (error instanceof Error && PROBLEMS_BY_ERROR[error.name]) || 'unexpected';
}
